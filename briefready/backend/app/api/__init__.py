"""Gemini 2.5 Flash client and structured anti-hallucination prompts."""

from app.ai.gemini_client import (
    DEFAULT_MODEL,
    DEFAULT_TEMPERATURE,
    GeminiAPIError,
    GeminiClient,
    GeminiConfigError,
    GeminiResponseError,
    parse_json_payload,
)
from app.ai.prompts import (
    DIFF_RESPONSE_SCHEMA,
    DIFF_SYSTEM_PROMPT,
    EXTRACTION_RESPONSE_SCHEMA,
    EXTRACTION_SYSTEM_PROMPT,
    build_diff_prompt,
    build_extraction_prompt,
)

__all__ = [
    # gemini_client.py
    "DEFAULT_MODEL",
    "DEFAULT_TEMPERATURE",
    "GeminiClient",
    "GeminiConfigError",
    "GeminiResponseError",
    "GeminiAPIError",
    "parse_json_payload",
    # prompts.py
    "EXTRACTION_SYSTEM_PROMPT",
    "DIFF_SYSTEM_PROMPT",
    "EXTRACTION_RESPONSE_SCHEMA",
    "DIFF_RESPONSE_SCHEMA",
    "build_extraction_prompt",
    "build_diff_prompt",
]
