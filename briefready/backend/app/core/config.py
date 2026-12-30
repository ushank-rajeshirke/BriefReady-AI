"""Central configuration, loaded once from the environment and backend/.env."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr, ValidationError, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"
DEFAULT_ALLOWED_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        extra="ignore",
        frozen=True,
    )

    gemini_api_key: SecretStr = Field(default_factory=lambda: SecretStr(""))
    gemini_model: str = Field(default="gemini-2.5-flash", min_length=1)
    # Support both ALLOWED_ORIGINS (canonical) and legacy ALLOWED_ORIGIN
    allowed_origins_env: str = Field(
        default=DEFAULT_ALLOWED_ORIGINS,
        validation_alias="ALLOWED_ORIGINS",
    )
    allowed_origin: str = Field(default="")
    port: int = Field(default=8000, ge=1, le=65535)
    environment: Literal["development", "production"] = "development"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    max_input_length: int = Field(default=10_000, ge=100, le=50_000)
    max_body_bytes: int = Field(default=524_288, ge=1_024, le=5_242_880)
    rate_limit: int = Field(default=10, ge=1)
    rate_limit_window_seconds: int = Field(default=60, ge=1)
    ai_timeout_seconds: float = Field(default=45, gt=0, le=180)

    @field_validator("allowed_origins_env", "allowed_origin")
    @classmethod
    def _no_wildcard(cls, value: str) -> str:
        if "*" in value:
            raise ValueError("wildcard origins are not allowed")
        return value

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key.get_secret_value().strip())

    @property
    def allowed_origins(self) -> list[str]:
        raw = self.allowed_origin.strip() or self.allowed_origins_env
        return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return the cached settings, failing with a message that never shows values."""
    try:
        return Settings()
    except ValidationError as exc:
        fields = ", ".join(str(e["loc"][0]).upper() for e in exc.errors())
        raise RuntimeError(f"Invalid or missing configuration: {fields}") from None
