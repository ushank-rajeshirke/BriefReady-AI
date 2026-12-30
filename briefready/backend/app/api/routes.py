"""API endpoints. This is the only place AI drafts become trusted response objects."""

import asyncio
import hashlib
import importlib
import json
from collections.abc import Awaitable
from typing import Any, Protocol, TypeVar

from fastapi import APIRouter, Depends, Request
from pydantic import TypeAdapter, ValidationError

from app.core.config import Settings
from app.schemas.brief import (
    AIResponseError,
    AITimeoutError,
    AnalyzeRequest,
    AnalyzeResponse,
    ApiError,
    ChangeType,
    ClarificationQuestion,
    Clause,
    ConflictAlert,
    ConflictDraft,
    DeliverableItem,
    DiffDraft,
    DiffItem,
    DiffRequest,
    DiffResponse,
    ErrorResponse,
    Evidence,
    EvidenceDraft,
    ExpectationGap,
    ExtractionDraft,
    HealthResponse,
    LockedBrief,
    QuarantinedItem,
    QuarantineItemType,
    QuarantineReason,
    Requirement,
    RequirementStatus,
    ResponseMeta,
    VerificationResult,
)
from app.services.clause_indexer import index_clauses

T = TypeVar("T")
API_VERSION = "1.0.0"


# ---------- Service protocols ----------


class AIClient(Protocol):
    async def extract_requirements(self, clauses: list[Clause]) -> ExtractionDraft: ...


class Verifier(Protocol):
    def verify_evidence(
        self,
        evidence: EvidenceDraft,
        clauses: list[Clause],
    ) -> VerificationResult: ...


class ConflictDetector(Protocol):
    def detect_conflicts(self, requirements: list[Requirement]) -> list[ConflictDraft]: ...


class DiffEngine(Protocol):
    async def compute_diff(
        self,
        brief: LockedBrief,
        reply_clauses: list[Clause],
    ) -> DiffDraft: ...


def _load(module: str, function: str) -> Any:
    """Import a service module lazily so routes stay decoupled and testable."""
    try:
        loaded = importlib.import_module(module)
    except ModuleNotFoundError as exc:
        if not exc.name or not f"{module}.".startswith(f"{exc.name}."):
            raise
        loaded = None
    if not callable(getattr(loaded, function, None)):
        raise ApiError(503, "SERVICE_NOT_READY", "A required service is not available yet.")
    return loaded


def get_ai_client() -> AIClient:
    return _load("app.ai.gemini_client", "extract_requirements")


def get_verifier() -> Verifier:
    return _load("app.services.verifier", "verify_evidence")


def get_conflict_detector() -> ConflictDetector:
    mod = _load("app.services.conflict_detector", "detect_requirement_conflicts")

    class _Adapter:
        def detect_conflicts(self, requirements: list[Requirement]) -> list[ConflictDraft]:
            return mod.detect_requirement_conflicts(requirements)

    return _Adapter()


def get_diff_engine() -> DiffEngine:
    return _load("app.services.diff_engine", "compute_diff")


def get_app_settings(request: Request) -> Settings:
    return request.app.state.settings


# ---------- helpers ----------


def _check_length(text: str, field: str, settings: Settings) -> None:
    if len(text) > settings.max_input_length:
        raise ApiError(
            413,
            "PAYLOAD_TOO_LARGE",
            f"{field} exceeds {settings.max_input_length} characters.",
        )


async def _call_ai(call: Awaitable[T], timeout: float) -> T:
    try:
        return await asyncio.wait_for(call, timeout)
    except TimeoutError:
        raise AITimeoutError from None
    except ValidationError:
        raise AIResponseError from None


def _validated(model: Any, value: Any) -> Any:
    try:
        return TypeAdapter(model).validate_python(value)
    except ValidationError:
        raise AIResponseError from None


def _ground(
    drafts: list[EvidenceDraft],
    clauses: list[Clause],
    source: str,
    verifier: Verifier,
) -> tuple[list[Evidence], tuple[EvidenceDraft, QuarantineReason] | None]:
    """Verify every quote. Returns (evidence, None) or ([], (draft, reason))."""
    by_id = {c.clause_id: c for c in clauses}
    verified: list[Evidence] = []
    for draft in drafts:
        result = verifier.verify_evidence(draft, clauses)
        clause = by_id.get(draft.clause_id)
        if clause is None:
            return [], (draft, QuarantineReason.UNKNOWN_CLAUSE)
        start, end = result.start_offset, result.end_offset
        if not (
            result.is_valid
            and draft.quote.strip()
            and start is not None
            and end is not None
            and clause.start_offset <= start < end <= clause.end_offset
            and source[start:end] == draft.quote
        ):
            return [], (draft, result.reason or QuarantineReason.QUOTE_NOT_FOUND)
        verified.append(
            Evidence(
                clause_id=draft.clause_id,
                quote=draft.quote,
                start_offset=start,
                end_offset=end,
            )
        )
    return verified, None


class _Quarantine:
    def __init__(self) -> None:
        self.items: list[QuarantinedItem] = []

    def add(
        self,
        item_type: QuarantineItemType,
        statement: str,
        reason: QuarantineReason,
        draft: EvidenceDraft | None = None,
    ) -> None:
        self.items.append(
            QuarantinedItem(
                quarantine_id=f"QT-{len(self.items) + 1}",
                item_type=item_type,
                statement=statement,
                reason=reason,
                claimed_clause_id=draft.clause_id if draft else None,
                claimed_quote=draft.quote if draft else None,
            )
        )


def _check_brief(brief: LockedBrief) -> None:
    """The brief comes back from the browser, so verify it again."""
    by_id = {c.clause_id: c for c in brief.clauses}
    genuine = brief.clauses == index_clauses(brief.source_text) and all(
        (clause := by_id.get(e.clause_id)) is not None
        and clause.start_offset <= e.start_offset < e.end_offset <= clause.end_offset
        and brief.source_text[e.start_offset:e.end_offset] == e.quote
        for requirement in brief.requirements
        for e in requirement.evidence
    )
    if not genuine:
        raise ApiError(422, "INVALID_BRIEF", "The locked brief does not match its source text.")


def _fingerprint(brief: LockedBrief) -> str:
    canonical = json.dumps(brief.model_dump(mode="json"), sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _build_draft_brief(
    channel: str,
    requirements: list[Requirement],
    questions: list[ClarificationQuestion],
    quarantined: list[QuarantinedItem],
) -> tuple[str, list[DeliverableItem]]:
    confirmed = [r for r in requirements if r.status is RequirementStatus.CONFIRMED]
    unclear = [r for r in requirements if r.status is RequirementStatus.UNCLEAR]
    missing = [r for r in requirements if r.status is RequirementStatus.MISSING]

    deliverables = [
        DeliverableItem(
            id=f"d-{idx}",
            text=r.statement,
            checked=True,
            clause_id=r.evidence[0].clause_id if r.evidence else None,
        )
        for idx, r in enumerate(confirmed, start=1)
    ]

    lines = [
        f"# BriefReady Draft Brief ({channel})",
        "",
        "## Confirmed Scope (Quote-Verified)",
        *([f"- [{r.evidence[0].clause_id}] {r.statement}" for r in confirmed if r.evidence] or ["- None verified yet."]),
        "",
        "## Unclear / Pending Confirmation",
        *([f"- [{r.evidence[0].clause_id}] {r.statement}" for r in unclear if r.evidence] or ["- None flagged."]),
        "",
        "## Missing Decisions",
        *([f"- {r.statement}" for r in missing] or ["- None missing."]),
    ]
    if questions:
        lines.extend(["", "## Questions to Send Client", *[f"- {q.question}" for q in questions]])
    if quarantined:
        lines.extend(
            [
                "",
                "## Excluded / Quarantined Claims",
                *[f"- [{q.quarantine_id}] {q.statement} ({q.reason.value})" for q in quarantined],
            ]
        )
    return "\n".join(lines), deliverables


# ---------- endpoints ----------

router = APIRouter(
    prefix="/api",
    responses={
        code: {"model": ErrorResponse}
        for code in (400, 413, 422, 429, 500, 502, 503, 504)
    },
)


@router.get("/health", response_model=HealthResponse)
async def api_health(settings: Settings = Depends(get_app_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        version=API_VERSION,
        gemini_configured=settings.gemini_configured,
        model=settings.gemini_model,
        mode="stateless-in-memory",
    )


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze(
    payload: AnalyzeRequest,
    settings: Settings = Depends(get_app_settings),
    ai: AIClient = Depends(get_ai_client),
    verifier: Verifier = Depends(get_verifier),
    detector: ConflictDetector = Depends(get_conflict_detector),
) -> AnalyzeResponse:
    source = payload.request_text
    _check_length(source, "request_text", settings)
    clauses = index_clauses(source)
    if not clauses:
        raise ApiError(422, "VALIDATION_ERROR", "No readable content was found.")

    raw = await _call_ai(ai.extract_requirements(list(clauses)), settings.ai_timeout_seconds)
    draft: ExtractionDraft = _validated(ExtractionDraft, raw)
    if len({r.ref for r in draft.requirements}) != len(draft.requirements):
        raise AIResponseError

    quarantine = _Quarantine()
    requirements: list[Requirement] = []
    ids: dict[str, str] = {}

    for item in draft.requirements:
        kind = QuarantineItemType.REQUIREMENT
        missing = item.status is RequirementStatus.MISSING
        if missing and item.evidence:
            quarantine.add(
                kind,
                item.statement,
                QuarantineReason.INVALID_REFERENCE,
                item.evidence[0],
            )
            continue
        if not missing and not item.evidence:
            quarantine.add(kind, item.statement, QuarantineReason.MISSING_EVIDENCE)
            continue
        evidence, failure = _ground(item.evidence, clauses, source, verifier)
        if failure:
            quarantine.add(kind, item.statement, failure[1], failure[0])
            continue
        ids[item.ref] = f"REQ-{len(requirements) + 1}"
        requirements.append(
            Requirement(
                requirement_id=ids[item.ref],
                statement=item.statement,
                category=item.category,
                status=item.status,
                evidence=evidence,
            )
        )

    gaps: list[ExpectationGap] = []
    for gap in draft.gaps:
        evidence, failure = _ground([gap.evidence], clauses, source, verifier)
        if failure:
            quarantine.add(
                QuarantineItemType.EXPECTATION_GAP,
                gap.explanation,
                failure[1],
                failure[0],
            )
            continue
        gaps.append(
            ExpectationGap(
                gap_id=f"GAP-{len(gaps) + 1}",
                requirement_id=ids.get(gap.requirement_ref or ""),
                evidence=evidence[0],
                explanation=gap.explanation,
                interpretations=gap.interpretations,
            )
        )

    questions: list[ClarificationQuestion] = []
    for question in draft.questions:
        linked = list(dict.fromkeys(ids[r] for r in question.requirement_refs if r in ids))
        if question.requirement_refs and not linked:
            continue
        questions.append(
            ClarificationQuestion(
                question_id=f"Q-{len(questions) + 1}",
                question=question.question,
                priority=question.priority,
                requirement_ids=linked,
            )
        )

    found: list[ConflictDraft] = _validated(
        list[ConflictDraft],
        detector.detect_conflicts([r.model_copy(deep=True) for r in requirements]),
    )
    accepted = set(ids.values())
    conflicts: list[ConflictAlert] = []
    for conflict in found:
        linked = list(dict.fromkeys(conflict.requirement_ids))
        if len(linked) >= 2 and accepted.issuperset(linked):
            conflicts.append(
                ConflictAlert(
                    conflict_id=f"CON-{len(conflicts) + 1}",
                    requirement_ids=linked,
                    severity=conflict.severity,
                    explanation=conflict.explanation,
                )
            )

    draft_brief, deliverables = _build_draft_brief(
        payload.channel.value,
        requirements,
        questions,
        quarantine.items,
    )

    return AnalyzeResponse(
        source_text=source,
        channel=payload.channel,
        clauses=clauses,
        requirements=requirements,
        expectation_gaps=gaps,
        conflicts=conflicts,
        questions=questions,
        quarantined=quarantine.items,
        draft_brief=draft_brief,
        deliverables=deliverables,
        meta=ResponseMeta(
            model=settings.gemini_model,
            gemini_configured=settings.gemini_configured,
            clause_count=len(clauses),
            quarantined_count=len(quarantine.items),
            conflict_count=len(conflicts),
        ),
    )


@router.post("/diff", response_model=DiffResponse)
async def diff(
    payload: DiffRequest,
    settings: Settings = Depends(get_app_settings),
    engine: DiffEngine = Depends(get_diff_engine),
    verifier: Verifier = Depends(get_verifier),
) -> DiffResponse:
    brief, reply = payload.locked_brief, payload.reply_text
    _check_length(brief.source_text, "source_text", settings)
    _check_length(reply, "reply_text", settings)
    _check_brief(brief)
    reply_clauses = index_clauses(reply, prefix="R")
    if not reply_clauses:
        raise ApiError(422, "VALIDATION_ERROR", "No readable content was found.")

    raw = await _call_ai(
        engine.compute_diff(brief.model_copy(deep=True), list(reply_clauses)),
        settings.ai_timeout_seconds,
    )
    draft: DiffDraft = _validated(DiffDraft, raw)

    known = {r.requirement_id: r for r in brief.requirements}
    quarantine = _Quarantine()
    items: list[DiffItem] = []
    resolved: set[str] = set()

    for change in draft.items:
        kind = QuarantineItemType.DIFF_ITEM
        statement = change.proposed_statement
        is_new = change.change_type == "new"
        if (change.requirement_id is not None) if is_new else (change.requirement_id not in known):
            quarantine.add(kind, statement, QuarantineReason.INVALID_REFERENCE)
            continue
        if not change.evidence:
            quarantine.add(kind, statement, QuarantineReason.MISSING_EVIDENCE)
            continue
        evidence, failure = _ground(change.evidence, reply_clauses, reply, verifier)
        if failure:
            quarantine.add(kind, statement, failure[1], failure[0])
            continue
        previous = None
        if change.requirement_id:
            previous = known[change.requirement_id].statement
            resolved.add(change.requirement_id)
        items.append(
            DiffItem(
                diff_id=f"D-{len(items) + 1}",
                change_type=ChangeType(change.change_type),
                requirement_id=change.requirement_id,
                previous_statement=previous,
                proposed_statement=statement,
                evidence=evidence,
                requires_approval=True,
            )
        )

    for requirement in brief.requirements:
        if (
            requirement.status is not RequirementStatus.CONFIRMED
            and requirement.requirement_id not in resolved
        ):
            items.append(
                DiffItem(
                    diff_id=f"D-{len(items) + 1}",
                    change_type=ChangeType.UNANSWERED,
                    requirement_id=requirement.requirement_id,
                    previous_statement=requirement.statement,
                    proposed_statement=None,
                    evidence=[],
                    requires_approval=False,
                )
            )

    return DiffResponse(
        brief_fingerprint=_fingerprint(brief),
        reply_text=reply,
        reply_clauses=reply_clauses,
        items=items,
        quarantined=quarantine.items,
        meta=ResponseMeta(
            model=settings.gemini_model,
            gemini_configured=settings.gemini_configured,
            clause_count=len(reply_clauses),
            quarantined_count=len(quarantine.items),
        ),
    )
