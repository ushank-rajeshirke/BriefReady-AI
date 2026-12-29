from __future__ import annotations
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
        """Build a ``GenerateContentConfig`` when google-genai types exist,
        else return an equivalent plain dict (easy to inspect in tests).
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
