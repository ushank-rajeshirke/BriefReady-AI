# TODO [ATHARVA]: Environment variables, input length caps, and rate limits.
"""Central configuration, loaded once from the environment and backend/.env."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, ValidationError, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore", frozen=True)

    gemini_api_key: SecretStr
    gemini_model: str = Field(min_length=1)
    allowed_origin: str = "http://localhost:3000"
    environment: Literal["development", "production"] = "development"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    max_input_length: int = Field(10_000, ge=100, le=50_000)
    max_body_bytes: int = Field(524_288, ge=1_024, le=5_242_880)
    rate_limit: int = Field(10, ge=1)
    rate_limit_window_seconds: int = Field(60, ge=1)
    ai_timeout_seconds: float = Field(45, gt=0, le=180)

    @field_validator("gemini_api_key")
    @classmethod
    def _key_present(cls, value: SecretStr) -> SecretStr:
        if not value.get_secret_value().strip():
            raise ValueError("must not be empty")
        return value

    @field_validator("allowed_origin")
    @classmethod
    def _no_wildcard(cls, value: str) -> str:
        if "*" in value:
            raise ValueError("wildcard origins are not allowed")
        return value

    @property
    def allowed_origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.allowed_origin.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return the cached settings, failing with a message that never shows values."""
    try:
        return Settings()
    except ValidationError as exc:
        fields = ", ".join(str(e["loc"][0]).upper() for e in exc.errors())
        raise RuntimeError(f"Invalid or missing configuration: {fields}") from None
