"""API tests. AI calls are replaced by test doubles; no real API key is needed."""

import asyncio
import logging
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.api import routes
from app.core.config import Settings
from app.main import create_app
from app.schemas.brief import AIUnavailableError, VerificationResult
from app.services.clause_indexer import index_clauses

TEXT = "Build a modern website. I need online ordering, but no payment system."
ORIGIN = "http://localhost:3000"


def verify(evidence, clauses):
    for c in clauses:
        position = c.original_text.find(evidence.quote)
        if c.clause_id == evidence.clause_id and position >= 0:
            start = c.start_offset + position
            return VerificationResult(is_valid=True, start_offset=start,
                                      end_offset=start + len(evidence.quote))
    return VerificationResult(is_valid=False, reason="quote_not_found")


def requirement(ref, quote, status="confirmed", clause="C2"):
    evidence = [{"clause_id": clause, "quote": quote}] if quote else []
    return {"ref": ref, "statement": f"Statement {ref}", "category": "functional",
            "status": status, "evidence": evidence}


async def extract(clauses):
    return {"requirements": [requirement("a", "online ordering"),
                             requirement("b", "free delivery"),
                             requirement("c", None, "missing")],
            "questions": [{"question": "Delivery?", "priority": "low",
                           "requirement_refs": ["b"]}]}


async def compute_diff(brief, clauses):
    brief.requirements.clear()  # must not affect the original
    return {"items": [{"change_type": "new", "proposed_statement": "Cash on pickup.",
                       "evidence": [{"clause_id": "R1", "quote": "cash"}]}]}


def make_client(extract_fn=extract, **overrides):
    values = {"gemini_api_key": "test", "gemini_model": "test-model",
              "allowed_origins_env": ORIGIN, "rate_limit": 100} | overrides
    app = create_app(Settings(_env_file=None, **values))
    app.dependency_overrides = {
        routes.get_ai_client: lambda: SimpleNamespace(extract_requirements=extract_fn),
        routes.get_verifier: lambda: SimpleNamespace(verify_evidence=verify),
        routes.get_conflict_detector: lambda: SimpleNamespace(detect_conflicts=lambda r: []),
        routes.get_diff_engine: lambda: SimpleNamespace(compute_diff=compute_diff),
    }
    return TestClient(app)


def analyze(client, text=TEXT):
    return client.post("/api/analyze", json={"request_text": text})


def locked_brief(client):
    body = analyze(client).json()
    return {k: body[k] for k in ("source_text", "clauses", "requirements", "questions")}


def test_health_root_and_headers():
    client = make_client()
    response = client.get("/health")
    assert response.json()["status"] == "ok"
    assert response.headers["x-content-type-options"] == "nosniff"
    api_health = client.get("/api/health").json()
    assert api_health["status"] == "ok"
    assert api_health["gemini_configured"] is True
    assert api_health["model"] == "test-model"
    assert api_health["mode"] == "stateless-in-memory"
    assert client.get("/").json()["name"] == "BriefReady API"
    assert client.get("/nope").json()["error"]["code"] == "NOT_FOUND"


def test_health_when_gemini_key_missing():
    client = make_client(gemini_api_key="")
    data = client.get("/api/health").json()
    assert data["status"] == "ok"
    assert data["gemini_configured"] is False


def test_analyze_quarantines_unsupported_claims():
    body = analyze(make_client()).json()
    assert [r["requirement_id"] for r in body["requirements"]] == ["REQ-1", "REQ-2"]
    evidence = body["requirements"][0]["evidence"][0]
    assert TEXT[evidence["start_offset"]:evidence["end_offset"]] == "online ordering"
    assert body["quarantined"][0]["claimed_quote"] == "free delivery"
    assert body["questions"] == []


@pytest.mark.parametrize("payload", [{}, {"request_text": ""}, {"request_text": " \n "},
                                     {"request_text": "..."}, {"request_text": 5},
                                     {"request_text": "Hi.", "extra": 1}])
def test_bad_analyze_payloads(payload):
    response = make_client().post("/api/analyze", json=payload)
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_invalid_json():
    response = make_client().post("/api/analyze", content="{oops",
                                  headers={"Content-Type": "application/json"})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_JSON")


def test_size_limits():
    assert analyze(make_client(max_input_length=100), "a" * 101).status_code == 413
    assert analyze(make_client(max_body_bytes=1024), "a" * 2000).status_code == 413


def test_rate_limit_has_cors_headers():
    client = make_client(rate_limit=1)
    analyze(client)
    response = client.post("/api/analyze", json={"request_text": TEXT},
                           headers={"Origin": ORIGIN})
    assert response.status_code == 429
    assert response.headers["retry-after"]
    assert response.headers["access-control-allow-origin"] == ORIGIN


def test_cors_rejects_unknown_origin():
    response = make_client().get("/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in response.headers


@pytest.mark.parametrize("error,status,code", [
    (AIUnavailableError("secret"), 503, "AI_UNAVAILABLE"),
    (RuntimeError("secret"), 500, "INTERNAL_ERROR"),
])
def test_failures_are_safe(error, status, code, caplog):
    async def boom(clauses):
        raise error

    response = analyze(make_client(boom))
    assert (response.status_code, response.json()["error"]["code"]) == (status, code)
    assert "secret" not in response.text + caplog.text


def test_timeout_and_malformed_ai_output():
    async def slow(clauses):
        await asyncio.sleep(1)

    async def junk(clauses):
        return {"requirements": "nope"}

    assert analyze(make_client(slow, ai_timeout_seconds=0.05)).status_code == 504
    assert analyze(make_client(junk)).status_code == 502


def test_analyze_enriches_draft_brief_deliverables_and_meta():
    body = analyze(make_client()).json()
    assert "draft_brief" in body and "online ordering" not in ""
    assert body["meta"]["mode"] == "stateless-in-memory"
    assert body["meta"]["clause_count"] == len(body["clauses"])
    assert body["meta"]["quarantined_count"] == len(body["quarantined"])
    assert len(body["deliverables"]) == 1  # only Confirmed REQ-1


def test_missing_api_key_returns_safe_503(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    from app.core.config import get_settings

    get_settings.cache_clear()
    try:
        client = make_client(gemini_api_key="")
        client.app.dependency_overrides = {}
        response = analyze(client)
        assert response.status_code == 503
        assert response.json()["error"]["code"] == "AI_UNAVAILABLE"
    finally:
        get_settings.cache_clear()


def test_diff_keeps_original_and_requires_approval():
    client = make_client()
    brief = locked_brief(client)
    response = client.post("/api/diff", json={"locked_brief": brief,
                                              "reply_text": "We take cash."})
    items = response.json()["items"]
    assert [i["change_type"] for i in items] == ["new", "unanswered"]
    assert items[0]["requires_approval"] is True


def test_diff_rejects_tampering_and_blank_reply():
    client = make_client()
    brief = locked_brief(client)
    blank = client.post("/api/diff", json={"locked_brief": brief, "reply_text": "  "})
    assert blank.status_code == 422
    brief["requirements"][0]["evidence"][0]["quote"] = "invented"
    response = client.post("/api/diff", json={"locked_brief": brief, "reply_text": "Cash."})
    assert response.json()["error"]["code"] == "INVALID_BRIEF"


def test_no_client_text_in_logs_or_files(tmp_path, monkeypatch, caplog):
    monkeypatch.chdir(tmp_path)
    with caplog.at_level(logging.DEBUG, logger="briefready"):
        assert analyze(make_client()).status_code == 200
    assert "online ordering" not in caplog.text
    assert list(tmp_path.iterdir()) == []


@pytest.mark.parametrize("text", [
    "", "- one\n- two", "1) Fast site.\r\n2) Cheap!", "Use e.g. Stripe v2.5 now.",
    "Launch 🚀 soon. Déjà vu? 早く。お願い。", "Same. Same.", "a wrapped\nline here.",
])
def test_indexer_offsets(text):
    clauses = index_clauses(text)
    assert clauses == index_clauses(text)
    previous_end = 0
    for c in clauses:
        assert c.start_offset >= previous_end
        assert text[c.start_offset:c.end_offset] == c.original_text
        previous_end = c.end_offset
