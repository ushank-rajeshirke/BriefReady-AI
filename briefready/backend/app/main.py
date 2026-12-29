# TODO [ATHARVA]: FastAPI app, CORS, security headers, and health check endpoint.
"""Application factory. Run with: uvicorn app.main:create_app --factory"""

import logging
import time
import uuid
from collections import deque
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException
from starlette.responses import JSONResponse

from app.api.routes import router
from app.core.config import Settings, get_settings
from app.schemas.brief import (
    AIServiceError, ApiError, ErrorBody, ErrorDetail, ErrorResponse,
)

VERSION = "1.0.0"
logger = logging.getLogger("briefready")


class RateLimiter:
    """Sliding window per client, in memory and per process."""

    def __init__(self, limit: int, window: int) -> None:
        self.limit, self.window = limit, window
        self.hits: dict[str, deque[float]] = {}

    def retry_after(self, key: str) -> int:
        """Record a request. Returns 0 if allowed, else seconds to wait."""
        now = time.monotonic()
        if len(self.hits) > 10_000:  # bound memory use
            self.hits = {k: v for k, v in self.hits.items() if v[-1] > now - self.window}
        queue = self.hits.setdefault(key, deque())
        while queue and queue[0] <= now - self.window:
            queue.popleft()
        if len(queue) >= self.limit:
            return int(queue[0] + self.window - now) + 1
        queue.append(now)
        return 0


def _error(request_id: str, status: int, code: str, message: str,
           details: list[ErrorDetail] | None = None,
           headers: dict[str, str] | None = None) -> JSONResponse:
    body = ErrorResponse(error=ErrorBody(
        code=code, message=message, details=details or [], request_id=request_id))
    return JSONResponse(body.model_dump(), status_code=status, headers=headers)


class GuardMiddleware:
    """Request ID, rate limit, body limit, security headers and last-resort errors."""

    def __init__(self, app, settings: Settings) -> None:
        self.app, self.settings = app, settings
        self.limiter = RateLimiter(settings.rate_limit, settings.rate_limit_window_seconds)

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_id = uuid.uuid4().hex
        scope.setdefault("state", {})["request_id"] = request_id
        path, started = scope["path"], False

        async def secure_send(message) -> None:
            nonlocal started
            if message["type"] == "http.response.start":
                started = True
                extra = {
                    "x-content-type-options": "nosniff",
                    "x-frame-options": "DENY",
                    "referrer-policy": "no-referrer",
                    "cache-control": "no-store",
                    "x-request-id": request_id,
                }
                if path not in ("/docs", "/redoc"):
                    extra["content-security-policy"] = "default-src 'none'; frame-ancestors 'none'"
                if self.settings.environment == "production":
                    extra["strict-transport-security"] = "max-age=31536000"
                message["headers"] = list(message.get("headers", [])) + [
                    (k.encode(), v.encode()) for k, v in extra.items()]
            await send(message)

        if scope["method"] == "POST" and path.startswith("/api/"):
            client = scope.get("client")
            wait = self.limiter.retry_after(client[0] if client else "unknown")
            if wait:
                await _error(request_id, 429, "RATE_LIMITED", "Too many requests.",
                             headers={"Retry-After": str(wait)})(scope, receive, secure_send)
                return

        # Read the body up to the limit (also covers chunked uploads), then replay it.
        body, more = bytearray(), True
        while more:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            body.extend(message.get("body", b""))
            more = message.get("more_body", False)
            if len(body) > self.settings.max_body_bytes:
                await _error(request_id, 413, "PAYLOAD_TOO_LARGE",
                             "Request body is too large.")(scope, receive, secure_send)
                return

        replayed = False

        async def replay():
            nonlocal replayed
            if replayed:
                return await receive()
            replayed = True
            return {"type": "http.request", "body": bytes(body), "more_body": False}

        try:
            await self.app(scope, replay, secure_send)
        except Exception as exc:
            # Log the type only: exception text can contain client content.
            logger.error("Unhandled %s request_id=%s", type(exc).__name__, request_id)
            if not started:
                await _error(request_id, 500, "INTERNAL_ERROR",
                             "An unexpected error occurred.")(scope, receive, secure_send)


def _register_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def api_error(request: Request, exc: ApiError):
        return _error(request.state.request_id, exc.status, exc.code, exc.message, exc.details)

    @app.exception_handler(AIServiceError)
    async def ai_error(request: Request, exc: AIServiceError):
        logger.warning("AI failure %s request_id=%s", exc.code, request.state.request_id)
        return _error(request.state.request_id, exc.status, exc.code, exc.message)

    @app.exception_handler(RequestValidationError)
    async def invalid(request: Request, exc: RequestValidationError):
        errors = exc.errors()
        if any(e["type"] == "json_invalid" for e in errors):
            return _error(request.state.request_id, 400, "INVALID_JSON", "Body is not valid JSON.")
        details = [ErrorDetail(  # never echo the submitted values
            field=".".join(str(p) for p in e["loc"] if p != "body")[:200] or "body",
            issue=e["msg"]) for e in errors[:20]]
        return _error(request.state.request_id, 422, "VALIDATION_ERROR",
                      "Request validation failed.", details)

    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException):
        code = {404: "NOT_FOUND", 405: "METHOD_NOT_ALLOWED"}.get(exc.status_code, "HTTP_ERROR")
        if exc.status_code == 400:
            code = "INVALID_JSON"
        return _error(request.state.request_id, exc.status_code, code,
                      "The request could not be handled.", headers=exc.headers)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    logging.basicConfig(level=settings.log_level,
                        format="%(asctime)s %(levelname)s %(name)s %(message)s")
    production = settings.environment == "production"

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        logger.info("BriefReady started model=%s", settings.gemini_model)
        yield
        logger.info("BriefReady stopped")

    app = FastAPI(
        title="BriefReady API", version=VERSION, lifespan=lifespan,
        description="Stateless client requirement analysis.",
        docs_url=None if production else "/docs",
        redoc_url=None,
        openapi_url=None if production else "/openapi.json",
    )
    app.state.settings = settings
    _register_handlers(app)
    app.include_router(router)

    @app.get("/")
    async def root() -> dict[str, str]:
        return {"name": "BriefReady API", "version": VERSION}

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok", "version": VERSION}

    # Added last = outermost, so CORS headers also appear on 413, 429 and 500.
    app.add_middleware(GuardMiddleware, settings=settings)
    app.add_middleware(
        CORSMiddleware, allow_origins=settings.allowed_origins,
        allow_methods=["GET", "POST"], allow_headers=["Content-Type"],
        expose_headers=["Retry-After", "X-Request-ID"], allow_credentials=False)
    return app
