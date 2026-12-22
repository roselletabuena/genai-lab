# Research & Design Decisions: Portfolio SSE Chat Streaming

**Feature**: `004-portfolio-sse-chat` ([GL-60](https://the-three-devsketeers.atlassian.net/browse/GL-60))
**Date**: 2026-12-23

No unresolved `NEEDS CLARIFICATION` items remain in `spec.md`. This document records the technical design decisions, rationale, and alternatives considered for the `ai_services/` FastAPI portfolio service.

---

## Decision 1: SSE Response Mechanism

- **Decision**: Use FastAPI's built-in `StreamingResponse` with `media_type="text/event-stream"` and an `async` generator yielding UTF-8 SSE frames formatted as `data: <json>\n\n`, with headers `Cache-Control: no-cache`, `Connection: keep-alive`, and `X-Accel-Buffering: no`.
- **Rationale**: Zero extra runtime dependencies beyond the existing `fastapi>=0.115.0` package. Directly supports `data: {"type":"..."}` JSON frames required by `GL-60` and works cleanly with both `uvicorn` and ASGI `httpx.AsyncClient` streaming tests.
- **Alternatives considered**:
  - `sse-starlette`: Adds an extra dependency whose primary benefits (ping heartbeats, `EventSourceResponse` helpers) are not needed for short-lived chat streams (`< 5–15s`).
  - WebSockets: Rejected because `GL-60` and `GL-69` standardize on stateless HTTP `POST` + SSE streaming.

## Decision 2: Pydantic v2 Request & Event Contracts

- **Decision**: Model request and SSE event payloads with Pydantic v2 in `ai_services/src/ai_services/portfolio/schemas.py`:
  - `Persona = Literal["recruiter", "developer", "client"]`
  - `Role = Literal["user", "assistant"]`
  - `ChatMessage` with `role: Role` and `content: str` (trimmed via `@field_validator`, `min_length=1`, `max_length=1000`).
  - `ChatRequest` with `message: str` (trimmed, `min_length=1`, `max_length=1000`), `persona: Persona`, and `history: list[ChatMessage]` (`default_factory=list`, `max_length=20`).
  - Discriminated event models: `TextDeltaEvent` (`type: Literal["text_delta"]`, `delta: str`), `DoneEvent` (`type: Literal["done"]`), `ErrorEvent` (`type: Literal["error"]`, `message: str`).
- **Rationale**: Satisfies Constitution Principle III (strict boundary validation) and produces FastAPI's standard HTTP `422` structured field error payload automatically before the streaming handler runs. Using `model_dump_json()` guarantees deterministic, valid JSON serialization for every SSE frame.
- **Alternatives considered**:
  - Manual dict validation inside route handler: Error-prone and duplicates what FastAPI + Pydantic v2 already provide with OpenAPI schema generation for free.
  - Shared `ai_services/shared/` schemas: Deferred until a second Lambda service exists; keeping schemas under `portfolio/` avoids premature abstraction.

## Decision 3: Graceful Client Disconnect & Error Handling

- **Decision**: In the SSE streaming generator (`stream_chat_events`), wrap iteration in `try ... except (asyncio.CancelledError, GeneratorExit)` to exit cleanly without logging an error traceback, and check `await request.is_disconnected()` before yielding each chunk. Catch unexpected `Exception` during generation, log the exception server-side, yield a single `ErrorEvent(message="...")` frame, and terminate the stream cleanly.
- **Rationale**: Handles both cooperative cancellation (`request.is_disconnected()`) and task cancellation (`asyncio.CancelledError`) under `uvicorn` and `httpx` tests so `TC-1.1BE-03` passes with zero unhandled tracebacks. Emitting `ErrorEvent` after headers are sent ensures the client never hangs on a silent mid-stream failure.
- **Alternatives considered**:
  - Relying solely on `request.is_disconnected()`: Does not always fire immediately if the ASGI server cancels the task directly. Combining both checks covers all disconnect paths.

## Decision 4: CORS Configuration via `pydantic-settings`

- **Decision**: Add `ai_services/src/ai_services/portfolio/config.py` using `pydantic-settings` (`BaseSettings`) with `CORS_ORIGINS` parsed as a comma-separated allowlist defaulting to `["https://roselle.dev", "https://www.roselle.dev", "http://localhost:3000"]`. Wire FastAPI's `CORSMiddleware` with `allow_origins=settings.cors_origins`, `allow_methods=["GET", "POST", "OPTIONS"]`, `allow_headers=["Content-Type", "Accept"]`, and `allow_credentials=False`.
- **Rationale**: Matches existing `ai_services/.env.example` (`CORS_ORIGINS=...`), avoids wildcard `*`, supports production (`roselle.dev` and `www.roselle.dev`) and local Next.js development (`http://localhost:3000`), and satisfies the `GL-60` clarification decision (public browser-callable endpoint with no `x-internal-api-key`).
- **Alternatives considered**:
  - Hardcoded origins in `main.py`: Makes local/staging configuration brittle.
  - `allow_origins=["*"]`: Rejected for security hygiene and explicit spec constraint (`FR-010`).

## Decision 5: Persona-Specific Deterministic Stub Streamer

- **Decision**: Isolate reply generation in `ai_services/src/ai_services/portfolio/services/chat_stream.py` behind an `async def iter_reply_chunks(request: ChatRequest) -> AsyncIterator[str]` interface that yields deterministic, persona-tailored chunks (`recruiter`, `developer`, `client`) with an optional small async delay (configurable / `0` or minimal in tests via dependency or settings) to allow incremental streaming and mid-stream cancellation testing.
- **Rationale**: Provides a clean seam for `1.6 BE` to swap in LangGraph / Bedrock streaming without altering route handlers, request validation, or SSE framing. Also satisfies the `GL-60` clarification to give each persona distinct stub text.
- **Alternatives considered**:
  - Hardcoding stub text directly inside the route handler: Tightly couples transport concerns to response generation and makes swapping in `1.6 BE` harder.

## Decision 6: Application Factory Pattern for Testing

- **Decision**: Expose `create_app(settings: Settings | None = None) -> FastAPI` in `ai_services/src/ai_services/portfolio/main.py` and instantiate module-level `app = create_app()` for `uvicorn` (`ai_services.portfolio.main:app`).
- **Rationale**: Keeps the documented entrypoint unchanged while allowing tests to inject custom CORS origins or streaming configuration cleanly without mutating global state.
