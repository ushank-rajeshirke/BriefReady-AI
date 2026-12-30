"""Stateless wrapper around Google Gemini 2.5 Flash JSON generation."""

from __future__ import annotations

import asyncio
import json
import os
import re
import time
from typing import Any, Mapping, Optional, Sequence

from app.ai.prompts import (
    DIFF_RESPONSE_SCHEMA,
    DIFF_SYSTEM_PROMPT,
    EXTRACTION_RESPONSE_SCHEMA,
    EXTRACTION_SYSTEM_PROMPT,
    build_diff_prompt,
    build_extraction_prompt,
)
from app.core.config import get_settings
from app.schemas.brief import (
    AIRateLimitError,
    AIResponseError,
    AITimeoutError,
    AIUnavailableError,
    Clause,
    ExtractionDraft,
    GapDraft,
    Level,
    QuestionDraft,
    RequirementCategory,
    RequirementDraft,
    RequirementStatus,
)

DEFAULT_MODEL = "gemini-2.5-flash"
DEFAULT_TEMPERATURE = 0.0
_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE | re.MULTILINE)


class GeminiConfigError(RuntimeError):
    """Raised when GEMINI_API_KEY or google-genai SDK is missing."""


class GeminiResponseError(ValueError):
    """Raised when Gemini returns empty or non-JSON content."""


class GeminiAPIError(RuntimeError):
    """Raised when Gemini API calls fail after retries."""


def parse_json_payload(raw_text: str) -> dict[str, Any]:
    """Parse a JSON object returned by Gemini, stripping accidental code fences."""
    if not isinstance(raw_text, str) or not raw_text.strip():
        raise GeminiResponseError("Gemini returned an empty response.")
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = _CODE_FENCE_RE.sub("", cleaned).strip()
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise GeminiResponseError(f"Gemini returned invalid JSON: {exc}") from exc
    if not isinstance(parsed, dict):
        raise GeminiResponseError(
            f"Expected top-level JSON object from Gemini, got {type(parsed).__name__}."
        )
    return parsed


def _is_retryable_error(exc: Exception) -> bool:
    """Heuristically identify transient 429 / 5xx network errors."""
    msg = str(exc).lower()
    return any(
        token in msg
        for token in (
            "429",
            "rate limit",
            "resource_exhausted",
            "500",
            "503",
            "504",
            "timeout",
            "temporarily unavailable",
            "deadline exceeded",
        )
    )


class GeminiClient:
    """Stateless wrapper around Google Gemini 2.5 Flash JSON generation."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        *,
        temperature: float = DEFAULT_TEMPERATURE,
        max_retries: int = 2,
        retry_backoff_seconds: float = 0.5,
        sdk_client: Any = None,
    ) -> None:
        self.model = model or os.getenv("GEMINI_MODEL", DEFAULT_MODEL)
        self.temperature = float(temperature)
        self.max_retries = max(0, int(max_retries))
        self.retry_backoff_seconds = max(0.0, float(retry_backoff_seconds))
        if sdk_client is not None:
            self._api_key = api_key or "injected"
            self._client = sdk_client
        else:
            resolved_key = (api_key or os.getenv("GEMINI_API_KEY") or "").strip()
            if not resolved_key:
                raise GeminiConfigError(
                    "GEMINI_API_KEY is not set. Copy backend/.env.example to "
                    "backend/.env and configure GEMINI_API_KEY."
                )
            self._api_key = resolved_key
            self._client = self._build_sdk_client(resolved_key)

    @staticmethod
    def _build_sdk_client(api_key: str) -> Any:
        try:
            from google import genai  # type: ignore[import-untyped]
        except ImportError as exc:
            raise GeminiConfigError(
                "google-genai package is not installed. Run: pip install google-genai"
            ) from exc
        return genai.Client(api_key=api_key)

    @staticmethod
    def _build_config(
        system_prompt: str,
        temperature: float,
        response_schema: Optional[Mapping[str, Any]],
    ) -> Any:
        """Build a GenerateContentConfig when google-genai types exist, else return a dict."""
        config_dict: dict[str, Any] = {
            "system_instruction": system_prompt,
            "temperature": temperature,
            "response_mime_type": "application/json",
        }
        if response_schema is not None:
            config_dict["response_schema"] = dict(response_schema)
        try:
            from google.genai import types  # type: ignore[import-untyped]

            return types.GenerateContentConfig(**config_dict)
        except ImportError:
            return config_dict

    def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        response_schema: Optional[Mapping[str, Any]] = None,
    ) -> dict[str, Any]:
        """Call Gemini with ``temperature=0.0`` and JSON mode, returning a dict."""
        config = self._build_config(system_prompt, self.temperature, response_schema)
        last_error: Optional[Exception] = None
        for attempt in range(self.max_retries + 1):
            try:
                response = self._client.models.generate_content(
                    model=self.model,
                    contents=user_prompt,
                    config=config,
                )
                raw_text = getattr(response, "text", None)
                return parse_json_payload(raw_text if isinstance(raw_text, str) else "")
            except GeminiResponseError:
                raise
            except Exception as exc:
                last_error = exc
                if attempt < self.max_retries and _is_retryable_error(exc):
                    time.sleep(self.retry_backoff_seconds * (2**attempt))
                    continue
                raise GeminiAPIError(f"Gemini API request failed: {exc}") from exc
        raise GeminiAPIError(f"Gemini API request failed: {last_error}")

    def extract_brief(
        self,
        clauses: Sequence[Any],
        *,
        vague_terms: Optional[Sequence[Mapping[str, Any]]] = None,
        conflicts: Optional[Sequence[Mapping[str, Any]]] = None,
    ) -> dict[str, Any]:
        """Extract raw requirements, expectation gaps, missing items, and summary."""
        user_prompt = build_extraction_prompt(
            clauses,
            vague_terms=vague_terms,
            conflicts=conflicts,
        )
        return self.generate_json(
            EXTRACTION_SYSTEM_PROMPT,
            user_prompt,
            response_schema=EXTRACTION_RESPONSE_SCHEMA,
        )

    def diff_reply(
        self,
        locked_brief: Sequence[Any],
        open_questions: Optional[Sequence[Any]],
        reply_clauses: Sequence[Any],
    ) -> dict[str, Any]:
        """Compare client reply clauses against a locked brief and open questions."""
        user_prompt = build_diff_prompt(locked_brief, open_questions, reply_clauses)
        return self.generate_json(
            DIFF_SYSTEM_PROMPT,
            user_prompt,
            response_schema=DIFF_RESPONSE_SCHEMA,
        )


# ---------- Adapters matching FastAPI route protocols ----------

_CATEGORY_MAP: dict[str, RequirementCategory] = {
    "feature": RequirementCategory.FUNCTIONAL,
    "functional": RequirementCategory.FUNCTIONAL,
    "scope": RequirementCategory.FUNCTIONAL,
    "deliverable": RequirementCategory.FUNCTIONAL,
    "constraint": RequirementCategory.NON_FUNCTIONAL,
    "non_functional": RequirementCategory.NON_FUNCTIONAL,
    "design": RequirementCategory.DESIGN,
    "content": RequirementCategory.CONTENT,
    "integration": RequirementCategory.INTEGRATION,
    "timeline": RequirementCategory.TIMELINE,
    "budget": RequirementCategory.BUDGET,
    "other": RequirementCategory.OTHER,
}

_STATUS_MAP: dict[str, RequirementStatus] = {
    "confirmed": RequirementStatus.CONFIRMED,
    "unclear": RequirementStatus.UNCLEAR,
    "missing": RequirementStatus.MISSING,
}


def _map_ai_exception(exc: Exception) -> Exception:
    msg = str(exc).lower()
    if isinstance(exc, GeminiConfigError):
        return AIUnavailableError("GEMINI_API_KEY is not configured.")
    if isinstance(exc, GeminiResponseError):
        return AIResponseError()
    if "429" in msg or "rate limit" in msg or "resource_exhausted" in msg:
        return AIRateLimitError()
    if "timeout" in msg or "deadline" in msg:
        return AITimeoutError()
    return AIUnavailableError()


def _to_extraction_draft(raw: dict[str, Any]) -> ExtractionDraft:
    requirements: list[RequirementDraft] = []
    questions: list[QuestionDraft] = []
    gaps: list[GapDraft] = []

    for idx, item in enumerate(raw.get("requirements") or [], start=1):
        if not isinstance(item, dict):
            continue
        ref = str(item.get("id") or f"r{idx}")[:40]
        statement = str(item.get("summary") or "").strip()
        if not statement:
            continue
        raw_cat = str(item.get("category") or "other").strip().lower()
        raw_status = str(item.get("status") or "unclear").strip().lower()
        status = _STATUS_MAP.get(raw_status, RequirementStatus.UNCLEAR)
        clause_id = str(item.get("clause_id") or "").strip()
        quote = str(item.get("quote") or "")
        evidence = (
            [{"clause_id": clause_id, "quote": quote}]
            if status is not RequirementStatus.MISSING and (clause_id or quote)
            else []
        )
        requirements.append(
            RequirementDraft(
                ref=ref,
                statement=statement,
                category=_CATEGORY_MAP.get(raw_cat, RequirementCategory.OTHER),
                status=status,
                evidence=evidence,
            )
        )

    for item in raw.get("missing_items") or []:
        if not isinstance(item, dict):
            continue
        topic = str(item.get("topic") or "Missing detail").strip()
        question = str(item.get("question") or "").strip()
        ref = f"m{len(requirements) + 1}"
        requirements.append(
            RequirementDraft(
                ref=ref,
                statement=f"Missing: {topic}",
                category=RequirementCategory.OTHER,
                status=RequirementStatus.MISSING,
                evidence=[],
            )
        )
        if question:
            questions.append(
                QuestionDraft(
                    question=question,
                    priority=Level.HIGH,
                    requirement_refs=[ref],
                )
            )

    for item in raw.get("expectation_gaps") or []:
        if not isinstance(item, dict):
            continue
        phrase = str(item.get("phrase") or "").strip()
        clause_id = str(item.get("clause_id") or "").strip()
        interp_a = str(item.get("interpretation_a") or "").strip()
        interp_b = str(item.get("interpretation_b") or "").strip()
        question = str(item.get("question") or "").strip()
        if not (phrase and clause_id and interp_a and interp_b):
            continue
        gaps.append(
            GapDraft(
                requirement_ref=None,
                evidence={"clause_id": clause_id, "quote": phrase},
                explanation=f'Ambiguous phrasing "{phrase}" needs clarification.',
                interpretations=[interp_a, interp_b],
            )
        )
        if question:
            questions.append(
                QuestionDraft(
                    question=question,
                    priority=Level.MEDIUM,
                    requirement_refs=[],
                )
            )

    return ExtractionDraft(requirements=requirements, gaps=gaps, questions=questions)


async def extract_requirements(clauses: list[Clause]) -> ExtractionDraft:
    """FastAPI dependency entrypoint: call Gemini 2.5 Flash at temp 0.0."""
    from app.services.conflict_detector import analyze_signals

    settings = get_settings()
    if not settings.gemini_configured:
        raise AIUnavailableError("GEMINI_API_KEY is not configured.")

    signals = analyze_signals(clauses)
    try:
        client = GeminiClient(
            api_key=settings.gemini_api_key.get_secret_value(),
            model=settings.gemini_model,
            temperature=DEFAULT_TEMPERATURE,
        )
        raw = await asyncio.to_thread(
            client.extract_brief,
            clauses,
            vague_terms=signals["vague_terms"],
            conflicts=signals["conflicts"],
        )
        return _to_extraction_draft(raw)
    except (AIUnavailableError, AITimeoutError, AIRateLimitError, AIResponseError):
        raise
    except Exception as exc:
        raise _map_ai_exception(exc) from None
