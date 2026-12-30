"""Reply comparison engine returning Answered / New / Changed items with reply quotes."""

from __future__ import annotations

import asyncio
import copy
import re
from typing import Any, Mapping, Optional, Sequence

from app.core.config import get_settings
from app.schemas.brief import (
    AIRateLimitError,
    AIResponseError,
    AITimeoutError,
    AIUnavailableError,
    Clause,
    DiffDraft,
    DiffItemDraft,
    LockedBrief,
)
from app.services.verifier import build_clause_map, verify_diff_result

_VALID_DECISIONS = frozenset({"accept", "reject", "pending"})
_CHANGE_CUES = re.compile(
    r"\b(actually|instead of|change(?:d| it)? to|switch(?:ing)? to|replace|"
    r"scratch that|pivot to|no longer|drop|remove|skip|push(?:ed)? (?:the )?"
    r"(?:budget|deadline|timeline)|move(?:d)? the deadline|increase|reduce|cut)\b",
    re.IGNORECASE,
)
_NEW_CUES = re.compile(
    r"\b(also add|can we (?:also )?(?:add|include)|plus we need|forgot to mention|"
    r"one more thing|oh and|in addition|on top of that|need to add|add a |add an )\b",
    re.IGNORECASE,
)
_MONEY_PATTERN = re.compile(
    r"(?:\$|€|£|₹|USD\s*|INR\s*)\s*\d[\d,]*(?:\.\d+)?(?:\s*[kK])?",
    re.IGNORECASE,
)
_TIMELINE_PATTERN = re.compile(
    r"\b(?:\d+\s*(?:day|days|week|weeks|month|months|hour|hours)|"
    r"next\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month)|"
    r"by\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|end of (?:week|month))|"
    r"tomorrow|asap)\b",
    re.IGNORECASE,
)
_STOPWORDS = frozenset(
    {
        "the", "and", "for", "that", "this", "with", "from", "have", "your",
        "what", "when", "where", "which", "would", "could", "should", "need",
        "want", "will", "into", "about", "like", "just", "make", "does", "are",
    }
)


def _to_dict(item: Any) -> dict[str, Any]:
    """Convert a mapping or Pydantic model object into a plain dict."""
    if isinstance(item, Mapping):
        return dict(item)
    if hasattr(item, "model_dump") and callable(item.model_dump):
        return dict(item.model_dump())
    if hasattr(item, "dict") and callable(item.dict):
        return dict(item.dict())
    raise TypeError(f"Expected mapping or model object, got {type(item).__name__}.")


def normalize_locked_brief(locked_brief: Sequence[Any]) -> list[dict[str, Any]]:
    """Return a clean list of requirement dicts from dicts or Pydantic objects."""
    normalized: list[dict[str, Any]] = []
    for idx, raw in enumerate(locked_brief or [], start=1):
        item = _to_dict(raw)
        item.setdefault("id", f"R{idx}")
        item.setdefault("category", "other")
        item.setdefault("status", "Confirmed")
        normalized.append(item)
    return normalized


def normalize_open_questions(open_questions: Optional[Sequence[Any]]) -> list[dict[str, Any]]:
    """Return a clean list of open-question dicts from dicts or Pydantic objects."""
    normalized: list[dict[str, Any]] = []
    for idx, raw in enumerate(open_questions or [], start=1):
        item = _to_dict(raw)
        item.setdefault("id", f"G{idx}")
        normalized.append(item)
    return normalized


def _dedupe_key(item: Mapping[str, Any]) -> tuple[str, str, str]:
    category = str(item.get("category") or "").lower()
    clause_id = str(item.get("clause_id") or "")
    norm_summary = re.sub(r"\s+", " ", str(item.get("summary") or "").strip().lower())
    return (category, clause_id, norm_summary)


def merge_diff_items(
    raw_ai_diff: Mapping[str, Any],
    reply_clauses: Sequence[Any],
    locked_brief: Sequence[Any],
    open_questions: Optional[Sequence[Any]] = None,
    *,
    case_sensitive: bool = True,
    min_quote_length: int = 3,
    include_heuristic_fallback: bool = False,
) -> dict[str, Any]:
    """Verify, deduplicate, and cross-check AI reply-diff items against brief IDs."""
    brief_items = normalize_locked_brief(locked_brief)
    questions = normalize_open_questions(open_questions)
    known_req_ids = {str(item["id"]) for item in brief_items}
    known_q_ids = {str(q["id"]) for q in questions}
    known_all_ids = known_req_ids | known_q_ids

    verified = verify_diff_result(
        raw_ai_diff,
        reply_clauses,
        case_sensitive=case_sensitive,
        min_quote_length=min_quote_length,
    )
    warnings: list[str] = []
    deduped: list[dict[str, Any]] = []
    seen: set[tuple[str, str, str]] = set()
    for item in verified["diff_items"]:
        key = _dedupe_key(item)
        if key in seen:
            continue
        seen.add(key)
        target_id = item.get("target_id")
        if target_id is not None and str(target_id).strip():
            tid = str(target_id).strip()
            item["target_id"] = tid
            if tid not in known_all_ids:
                warnings.append(
                    f"Diff item references unknown target_id '{tid}'; unlinking reference."
                )
                item["target_id"] = None
        else:
            item["target_id"] = None
        item.setdefault("previous_value", None)
        item.setdefault("proposed_value", None)
        item.setdefault("decision", "pending")
        item.setdefault("source", "ai")
        deduped.append(item)

    if include_heuristic_fallback and not deduped:
        heuristics = detect_heuristic_diff(
            reply_clauses,
            brief_items,
            open_questions=questions,
        )
        for h_item in heuristics:
            key = _dedupe_key(h_item)
            if key not in seen:
                seen.add(key)
                deduped.append(h_item)

    for idx, item in enumerate(deduped, start=1):
        item["id"] = f"D{idx}"

    return {
        "diff_items": deduped,
        "answered": [i for i in deduped if i["category"] == "answered"],
        "new": [i for i in deduped if i["category"] == "new"],
        "changed": [i for i in deduped if i["category"] == "changed"],
        "quarantined": verified["quarantined"],
        "warnings": warnings,
    }


def _significant_tokens(text: str) -> set[str]:
    return {
        w
        for w in re.findall(r"[a-z0-9]{4,}", text.lower())
        if w not in _STOPWORDS
    }


def detect_heuristic_diff(
    reply_clauses: Sequence[Any],
    locked_brief: Sequence[Any],
    open_questions: Optional[Sequence[Any]] = None,
) -> list[dict[str, Any]]:
    """Lightweight deterministic fallback detector for client replies."""
    clause_map = build_clause_map(reply_clauses)
    brief_items = normalize_locked_brief(locked_brief)
    questions = normalize_open_questions(open_questions)
    items: list[dict[str, Any]] = []
    q_tokens = [
        (q, _significant_tokens(f"{q.get('phrase', '')} {q.get('question', '')}"))
        for q in questions
    ]
    req_tokens = [
        (r, _significant_tokens(f"{r.get('category', '')} {r.get('summary', '')}"))
        for r in brief_items
    ]

    for clause_id, text in clause_map.items():
        stripped = text.strip()
        if not stripped:
            continue
        reply_toks = _significant_tokens(stripped)
        matched_change = False

        if _CHANGE_CUES.search(stripped):
            target_id = None
            prev_val = None
            best_overlap = 0
            for req, toks in req_tokens:
                overlap = len(reply_toks & toks)
                if overlap > best_overlap:
                    best_overlap = overlap
                    target_id = req["id"]
                    prev_val = req.get("summary")
            proposed = stripped
            money_match = _MONEY_PATTERN.search(stripped)
            time_match = _TIMELINE_PATTERN.search(stripped)
            if money_match:
                proposed = f"Budget updated to {money_match.group(0).strip()}"
            elif time_match:
                proposed = f"Timeline updated to {time_match.group(0).strip()}"
            items.append(
                {
                    "id": f"D{len(items) + 1}",
                    "category": "changed",
                    "target_id": target_id,
                    "summary": f"Proposed change detected in {clause_id}",
                    "previous_value": prev_val,
                    "proposed_value": proposed,
                    "clause_id": clause_id,
                    "quote": stripped,
                    "match_type": "exact",
                    "quote_span": [0, len(stripped)],
                    "decision": "pending",
                    "source": "heuristic",
                }
            )
            matched_change = True

        if _NEW_CUES.search(stripped):
            items.append(
                {
                    "id": f"D{len(items) + 1}",
                    "category": "new",
                    "target_id": None,
                    "summary": f"New scope request detected in {clause_id}",
                    "previous_value": None,
                    "proposed_value": stripped,
                    "clause_id": clause_id,
                    "quote": stripped,
                    "match_type": "exact",
                    "quote_span": [0, len(stripped)],
                    "decision": "pending",
                    "source": "heuristic",
                }
            )
            continue

        if not matched_change and reply_toks:
            best_q = None
            best_score = 0
            for q, toks in q_tokens:
                if not toks:
                    continue
                overlap = len(reply_toks & toks)
                if overlap > best_score:
                    best_score = overlap
                    best_q = q
            if best_q is not None and best_score >= 1:
                items.append(
                    {
                        "id": f"D{len(items) + 1}",
                        "category": "answered",
                        "target_id": best_q["id"],
                        "summary": f"Reply appears to address question {best_q['id']}",
                        "previous_value": best_q.get("question"),
                        "proposed_value": stripped,
                        "clause_id": clause_id,
                        "quote": stripped,
                        "match_type": "exact",
                        "quote_span": [0, len(stripped)],
                        "decision": "pending",
                        "source": "heuristic",
                    }
                )
    return items


def apply_decisions(
    locked_brief: Sequence[Any],
    diff_items: Sequence[Mapping[str, Any]],
    decisions: Mapping[str, str],
) -> dict[str, Any]:
    """Immutably apply Accept/Reject decisions from the Scope-Lock diff UI."""
    updated = copy.deepcopy(normalize_locked_brief(locked_brief))
    by_id = {str(item["id"]): item for item in updated}
    accepted_ids: list[str] = []
    rejected_ids: list[str] = []
    pending_ids: list[str] = []
    answered_question_ids: list[str] = []
    next_req_num = len(updated) + 1

    for raw_diff in diff_items:
        diff_id = str(raw_diff["id"])
        decision = str(decisions.get(diff_id, raw_diff.get("decision", "pending"))).lower()
        if decision not in _VALID_DECISIONS:
            raise ValueError(
                f"Invalid decision '{decision}' for diff item '{diff_id}'. "
                "Expected 'accept', 'reject', or 'pending'."
            )
        if decision == "pending":
            pending_ids.append(diff_id)
            continue
        if decision == "reject":
            rejected_ids.append(diff_id)
            continue

        accepted_ids.append(diff_id)
        category = str(raw_diff.get("category") or "").lower()
        target_id = raw_diff.get("target_id")
        proposed = str(raw_diff.get("proposed_value") or raw_diff.get("summary") or "").strip()

        if category == "new":
            new_req = {
                "id": f"R{next_req_num}",
                "category": "scope",
                "summary": proposed,
                "status": "Confirmed",
                "clause_id": raw_diff.get("clause_id"),
                "quote": raw_diff.get("quote"),
                "source_diff_id": diff_id,
            }
            next_req_num += 1
            updated.append(new_req)
            by_id[new_req["id"]] = new_req
        elif category == "changed":
            if target_id and str(target_id) in by_id:
                req = by_id[str(target_id)]
                req["previous_summary"] = req.get("summary")
                req["summary"] = proposed
                req["status"] = "Confirmed"
                req["clause_id"] = raw_diff.get("clause_id")
                req["quote"] = raw_diff.get("quote")
                req["source_diff_id"] = diff_id
            else:
                new_req = {
                    "id": f"R{next_req_num}",
                    "category": "scope",
                    "summary": proposed,
                    "status": "Confirmed",
                    "clause_id": raw_diff.get("clause_id"),
                    "quote": raw_diff.get("quote"),
                    "source_diff_id": diff_id,
                }
                next_req_num += 1
                updated.append(new_req)
                by_id[new_req["id"]] = new_req
        elif category == "answered":
            if target_id and str(target_id) in by_id:
                req = by_id[str(target_id)]
                req["status"] = "Confirmed"
                req["answer_note"] = proposed
                req["source_diff_id"] = diff_id
            elif target_id:
                answered_question_ids.append(str(target_id))

    return {
        "updated_requirements": updated,
        "accepted_ids": accepted_ids,
        "rejected_ids": rejected_ids,
        "pending_ids": pending_ids,
        "answered_question_ids": answered_question_ids,
    }


async def compute_diff(brief: LockedBrief, reply_clauses: list[Clause]) -> DiffDraft:
    """FastAPI dependency entrypoint: compare reply clauses against locked brief via Gemini."""
    from app.ai.gemini_client import GeminiClient, _map_ai_exception

    settings = get_settings()
    if not settings.gemini_configured:
        raise AIUnavailableError("GEMINI_API_KEY is not configured.")

    brief_dicts = [
        {"id": r.requirement_id, "category": r.category.value, "summary": r.statement, "status": r.status.value}
        for r in brief.requirements
    ]
    question_dicts = [
        {"id": q.question_id, "question": q.question, "requirement_ids": q.requirement_ids}
        for q in brief.questions
    ]
    try:
        client = GeminiClient(
            api_key=settings.gemini_api_key.get_secret_value(),
            model=settings.gemini_model,
            temperature=0.0,
        )
        raw = await asyncio.to_thread(
            client.diff_reply,
            brief_dicts,
            question_dicts,
            reply_clauses,
        )
    except (AIUnavailableError, AITimeoutError, AIRateLimitError, AIResponseError):
        raise
    except Exception as exc:
        raise _map_ai_exception(exc) from None

    draft_items: list[DiffItemDraft] = []
    for entry in raw.get("diff_items") or []:
        if not isinstance(entry, dict):
            continue
        cat = str(entry.get("category") or "").strip().lower()
        if cat not in ("answered", "new", "changed"):
            continue
        stmt = str(entry.get("proposed_value") or entry.get("summary") or "").strip()
        if not stmt:
            continue
        cid = str(entry.get("clause_id") or "").strip()
        quote = str(entry.get("quote") or "")
        target_id = entry.get("target_id")
        draft_items.append(
            DiffItemDraft(
                change_type=cat,  # type: ignore[arg-type]
                requirement_id=str(target_id).strip() if cat != "new" and target_id else None,
                proposed_statement=stmt,
                evidence=[{"clause_id": cid, "quote": quote}] if (cid or quote) else [],
            )
        )
    return DiffDraft(items=draft_items)
