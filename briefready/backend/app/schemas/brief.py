"""Shared contract: API models, AI draft models, and shared exceptions."""

from enum import StrEnum
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, model_validator

HARD_TEXT_LIMIT = 50_000


def _clean_text(value: str) -> str:
    """Reject unusable text without modifying it, so offsets stay valid."""
    if not value.strip():
        raise ValueError("Must not be blank.")
    if "\x00" in value:
        raise ValueError("Must not contain null characters.")
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        raise ValueError("Must be valid Unicode.") from None
    return value


SourceText = Annotated[str, Field(max_length=HARD_TEXT_LIMIT), AfterValidator(_clean_text)]
ShortText = Annotated[str, Field(max_length=2_000), AfterValidator(_clean_text)]
Offset = Annotated[int, Field(ge=0)]


class RequirementStatus(StrEnum):
    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    MISSING = "missing"


class RequirementCategory(StrEnum):
    FUNCTIONAL = "functional"
    NON_FUNCTIONAL = "non_functional"
    DESIGN = "design"
    CONTENT = "content"
    INTEGRATION = "integration"
    TIMELINE = "timeline"
    BUDGET = "budget"
    OTHER = "other"


class SourceChannel(StrEnum):
    WHATSAPP = "WhatsApp"
    SLACK = "Slack"
    EMAIL = "Email"
    SAMPLE = "Sample"


class Origin(StrEnum):
    AI = "ai"
    USER = "user"


class Level(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class ChangeType(StrEnum):
    ANSWERED = "answered"
    NEW = "new"
    CHANGED = "changed"
    UNANSWERED = "unanswered"


class QuarantineItemType(StrEnum):
    REQUIREMENT = "requirement"
    EXPECTATION_GAP = "expectation_gap"
    DIFF_ITEM = "diff_item"


class QuarantineReason(StrEnum):
    UNKNOWN_CLAUSE = "unknown_clause"
    QUOTE_NOT_FOUND = "quote_not_found"
    MISSING_EVIDENCE = "missing_evidence"
    INVALID_REFERENCE = "invalid_reference"


class ApiModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------- API models ----------


class Clause(ApiModel):
    clause_id: str = Field(pattern=r"^[CR][1-9]\d*$", description="C=request, R=reply")
    original_text: str = Field(min_length=1, max_length=HARD_TEXT_LIMIT)
    start_offset: Offset = Field(description="Code point offset, inclusive")
    end_offset: Offset = Field(description="Code point offset, exclusive")


class Evidence(ApiModel):
    clause_id: str = Field(pattern=r"^[CR][1-9]\d*$")
    quote: str = Field(min_length=1, max_length=HARD_TEXT_LIMIT)
    start_offset: Offset
    end_offset: Offset


class Requirement(ApiModel):
    requirement_id: str = Field(pattern=r"^REQ-[1-9]\d*$")
    statement: ShortText
    category: RequirementCategory
    status: RequirementStatus
    origin: Origin = Origin.AI
    evidence: list[Evidence] = Field(default_factory=list, max_length=20)

    @model_validator(mode="after")
    def _evidence_rules(self) -> "Requirement":
        if self.origin is Origin.AI:
            if (self.status is RequirementStatus.MISSING) == bool(self.evidence):
                raise ValueError("Evidence does not match the requirement status.")
        return self


class ExpectationGap(ApiModel):
    gap_id: str
    requirement_id: str | None
    evidence: Evidence
    explanation: ShortText
    interpretations: list[ShortText] = Field(min_length=2, max_length=4)


class ConflictAlert(ApiModel):
    conflict_id: str
    requirement_ids: list[str] = Field(min_length=2)
    severity: Level
    explanation: ShortText


class ClarificationQuestion(ApiModel):
    question_id: str = Field(max_length=20)
    question: ShortText
    priority: Level
    requirement_ids: list[str] = Field(max_length=200)


class DeliverableItem(ApiModel):
    id: str
    text: ShortText
    checked: bool = True
    clause_id: str | None = None


class QuarantinedItem(ApiModel):
    quarantine_id: str
    item_type: QuarantineItemType
    statement: str
    claimed_clause_id: str | None
    claimed_quote: str | None
    reason: QuarantineReason


class ResponseMeta(ApiModel):
    model: str
    mode: Literal["stateless-in-memory"] = "stateless-in-memory"
    gemini_configured: bool
    clause_count: int
    quarantined_count: int
    conflict_count: int = 0


class HealthResponse(ApiModel):
    status: Literal["ok"] = "ok"
    version: str
    gemini_configured: bool
    model: str
    mode: Literal["stateless-in-memory"] = "stateless-in-memory"


class AnalyzeRequest(ApiModel):
    request_text: SourceText = Field(description="The client's request, unmodified")
    channel: SourceChannel = SourceChannel.WHATSAPP


class AnalyzeResponse(ApiModel):
    source_text: str
    channel: SourceChannel = SourceChannel.WHATSAPP
    clauses: list[Clause]
    requirements: list[Requirement]
    expectation_gaps: list[ExpectationGap]
    conflicts: list[ConflictAlert]
    questions: list[ClarificationQuestion]
    quarantined: list[QuarantinedItem]
    draft_brief: str = ""
    deliverables: list[DeliverableItem] = Field(default_factory=list)
    meta: ResponseMeta | None = None


class LockedBrief(ApiModel):
    source_text: SourceText
    clauses: list[Clause] = Field(min_length=1)
    requirements: list[Requirement] = Field(min_length=1, max_length=200)
    questions: list[ClarificationQuestion] = Field(default_factory=list, max_length=200)

    @model_validator(mode="after")
    def _references(self) -> "LockedBrief":
        ids = [r.requirement_id for r in self.requirements]
        if len(ids) != len(set(ids)):
            raise ValueError("Requirement IDs must be unique.")
        if any(set(q.requirement_ids) - set(ids) for q in self.questions):
            raise ValueError("A question refers to an unknown requirement.")
        return self


class DiffRequest(ApiModel):
    locked_brief: LockedBrief
    reply_text: SourceText


class DiffItem(ApiModel):
    diff_id: str
    change_type: ChangeType
    requirement_id: str | None
    previous_statement: str | None
    proposed_statement: str | None
    evidence: list[Evidence]
    requires_approval: bool


class DiffResponse(ApiModel):
    brief_fingerprint: str
    reply_text: str
    reply_clauses: list[Clause]
    items: list[DiffItem]
    quarantined: list[QuarantinedItem]
    meta: ResponseMeta | None = None


class ErrorDetail(ApiModel):
    field: str
    issue: str


class ErrorBody(ApiModel):
    code: str
    message: str
    details: list[ErrorDetail] = Field(default_factory=list)
    request_id: str


class ErrorResponse(ApiModel):
    error: ErrorBody


# ---------- AI draft models (untrusted until verified) ----------


class DraftModel(BaseModel):
    model_config = ConfigDict(extra="ignore")


class EvidenceDraft(DraftModel):
    clause_id: str = Field(max_length=20)
    quote: str = Field(max_length=HARD_TEXT_LIMIT)


class RequirementDraft(DraftModel):
    ref: str = Field(min_length=1, max_length=40)
    statement: ShortText
    category: RequirementCategory
    status: RequirementStatus
    evidence: list[EvidenceDraft] = Field(default_factory=list, max_length=20)


class GapDraft(DraftModel):
    requirement_ref: str | None = None
    evidence: EvidenceDraft
    explanation: ShortText
    interpretations: list[ShortText] = Field(min_length=2, max_length=4)


class QuestionDraft(DraftModel):
    question: ShortText
    priority: Level
    requirement_refs: list[str] = Field(default_factory=list, max_length=200)


class ExtractionDraft(DraftModel):
    requirements: list[RequirementDraft] = Field(max_length=200)
    gaps: list[GapDraft] = Field(default_factory=list, max_length=100)
    questions: list[QuestionDraft] = Field(default_factory=list, max_length=100)


class ConflictDraft(DraftModel):
    requirement_ids: list[str]
    severity: Level
    explanation: ShortText


class DiffItemDraft(DraftModel):
    change_type: Literal["answered", "new", "changed"]
    requirement_id: str | None = None
    proposed_statement: ShortText
    evidence: list[EvidenceDraft] = Field(default_factory=list, max_length=20)


class DiffDraft(DraftModel):
    items: list[DiffItemDraft] = Field(max_length=200)


class VerificationResult(DraftModel):
    is_valid: bool
    start_offset: int | None = None
    end_offset: int | None = None
    reason: QuarantineReason | None = None


# ---------- shared exceptions ----------


class ApiError(Exception):
    """An error that is safe to show to the client."""

    def __init__(
        self,
        status: int,
        code: str,
        message: str,
        details: list[ErrorDetail] | None = None,
    ) -> None:
        super().__init__(code)
        self.status, self.code, self.message = status, code, message
        self.details = details or []


class AIServiceError(Exception):
    status, code, message = 503, "AI_UNAVAILABLE", "The AI service is unavailable."


class AIUnavailableError(AIServiceError):
    pass


class AITimeoutError(AIServiceError):
    status, code, message = 504, "AI_TIMEOUT", "The AI service took too long."


class AIRateLimitError(AIServiceError):
    status, code, message = 503, "AI_RATE_LIMITED", "The AI service is busy. Try again soon."


class AIResponseError(AIServiceError):
    status, code, message = 502, "AI_INVALID_RESPONSE", "The AI service returned unusable output."
