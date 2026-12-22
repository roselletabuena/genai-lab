---

description: "Dependency-ordered implementation tasks for GL-60 Portfolio SSE Chat Streaming"
---

# Tasks: Portfolio SSE Chat Streaming

**Input**: Design documents from `/specs/004-portfolio-sse-chat/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api.md`, `quickstart.md`

**Jira**: [GL-60](https://the-three-devsketeers.atlassian.net/browse/GL-60) (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59))

**Tests**: Required per Constitution Principle I (TDD at Public Seams — write failing tests against public HTTP/SSE boundaries before implementing production code).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Maps to user stories in `spec.md` (`US1`, `US2`, `US3`, `US4`)
- Exact repository-relative paths included in every task

---

## Phase 1: Setup (Shared Package Structure)

**Purpose**: Create package subdirectories and verify the Python environment matches `plan.md`.

- [X] T001 Create package directories and `__init__.py` markers in `ai_services/src/ai_services/portfolio/routers/__init__.py`, `ai_services/src/ai_services/portfolio/services/__init__.py`, and `ai_services/tests/portfolio/__init__.py`
- [X] T002 [P] Update `ai_services/.env.example` so `CORS_ORIGINS` default includes `https://roselle.dev,https://www.roselle.dev,http://localhost:3000` (matching `contracts/api.md`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Configuration, boundary schemas, and application factory required before user story endpoints can be implemented.

**⚠️ CRITICAL**: Complete this phase before starting User Story phases.

- [X] T003 [P] Create `Settings` configuration class in `ai_services/src/ai_services/portfolio/config.py` using `pydantic-settings` (`APP_ENV`, `HOST`, `PORT`, `CORS_ORIGINS` parsed as comma-separated allowlist defaulting to `["https://roselle.dev", "https://www.roselle.dev", "http://localhost:3000"]`, no wildcard `"*"`, plus configurable `STREAM_CHUNK_DELAY_SECONDS` defaulting to `0.0`)
- [X] T004 [P] Create Pydantic v2 boundary contracts in `ai_services/src/ai_services/portfolio/schemas.py`:
  - `Persona = Literal["recruiter", "developer", "client"]`
  - `MessageRole = Literal["user", "assistant"]`
  - `ChatMessage` (`role: MessageRole`, `content: str` trimmed via `@field_validator`, `min_length=1`, `max_length=1000`)
  - `ChatRequest` (`message: str` trimmed via `@field_validator`, `min_length=1`, `max_length=1000`, `persona: Persona`, `history: list[ChatMessage]` default `[]`, `max_length=20`)
  - `TextDeltaEvent` (`type: Literal["text_delta"]`, `delta: str`), `DoneEvent` (`type: Literal["done"]`), `ErrorEvent` (`type: Literal["error"]`, `message: str`), and `StreamEvent` discriminated union
  - `HealthResponse` (`status: Literal["ok"] = "ok"`)
- [X] T005 Update `ai_services/src/ai_services/portfolio/main.py` to expose `create_app(settings: Settings | None = None) -> FastAPI` with `CORSMiddleware` (`allow_origins=settings.cors_origins`, `allow_methods=["GET", "POST", "OPTIONS"]`, `allow_headers=["Content-Type", "Accept"]`, `allow_credentials=False`) and keep module-level `app = create_app()` as the ASGI entrypoint (depends on T003)

**Checkpoint**: Foundation ready — `create_app()`, `Settings`, and Pydantic v2 schemas are in place for all user stories.

---

## Phase 3: User Story 1 - Stream a chat reply progressively (Priority: P1) 🎯 MVP

**Goal**: Deliver `POST /api/chat` with `text/event-stream` SSE output, persona-specific deterministic `text_delta` frames, terminal `done` frame, and CORS support for `roselle.dev` (`TC-1.1BE-01`).

**Independent Test**: Send a valid `POST /api/chat` request with `{"message": "What AWS systems has Roselle built?", "persona": "developer", "history": []}` and verify HTTP `200`, `Content-Type: text/event-stream`, multiple incremental `text_delta` frames, exactly one terminal `done` frame, distinct persona-specific text across `"recruiter"`, `"developer"`, and `"client"`, and CORS preflight acceptance for `https://roselle.dev`.

### Tests for User Story 1 (Red First)

- [X] T006 [P] [US1] Write failing integration tests in `ai_services/tests/portfolio/test_chat.py` covering `TC-1.1BE-01`: valid `POST /api/chat` returning HTTP `200`, `text/event-stream` + `Cache-Control: no-cache` + `X-Accel-Buffering: no`, incremental `data: {"type":"text_delta","delta":"..."}` frames followed by exactly one terminal `data: {"type":"done"}`, persona-specific replies for `"recruiter"`, `"developer"`, and `"client"`, optional `history` omitted vs populated (up to 20 turns), and CORS preflight for `https://roselle.dev` / `https://www.roselle.dev` / rejection of unlisted origin

### Implementation for User Story 1

- [X] T007 [P] [US1] Implement persona-specific deterministic chunk generator `iter_reply_chunks(request: ChatRequest, chunk_delay_seconds: float = 0.0) -> AsyncIterator[str]` in `ai_services/src/ai_services/portfolio/services/chat_stream.py` (seam for future `1.6 BE` LangGraph integration; distinct phrasing for `"recruiter"`, `"developer"`, and `"client"`; depends on T004)
- [X] T008 [US1] Implement SSE router and `POST /api/chat` endpoint in `ai_services/src/ai_services/portfolio/routers/chat.py` using FastAPI `StreamingResponse` (`media_type="text/event-stream"`, headers `Cache-Control: no-cache`, `Connection: keep-alive`, `X-Accel-Buffering: no`), formatting `TextDeltaEvent` and single terminal `DoneEvent` frames as `data: <json>\n\n` (depends on T004, T007)
- [X] T009 [US1] Register the chat router on `create_app()` in `ai_services/src/ai_services/portfolio/main.py` (depends on T005, T008)

**Checkpoint**: User Story 1 (`MVP`) is independently functional and passes `TC-1.1BE-01` + CORS checks.

---

## Phase 4: User Story 2 - Reject invalid chat requests with clear field errors (Priority: P1)

**Goal**: Verify and harden pre-stream HTTP `422` validation for empty/whitespace messages, length boundaries (`1000`/`1001`), unsupported personas, and malformed/oversized `history` (`TC-1.1BE-02`).

**Independent Test**: Send invalid `POST /api/chat` payloads (`message: ""`, `message: "   "`, 1,001-char `message`, `persona: "admin"`, 21-turn `history`, `role: "system"`, whitespace-only or 1,001-char `history[i].content`) and assert HTTP `422` with structured `detail` entries pointing to the failing field and zero stream frames emitted. Also verify boundary acceptance at `1000` chars and `20` turns.

### Tests for User Story 2 (Red First)

- [X] T010 [P] [US2] Add failing validation & boundary tests in `ai_services/tests/portfolio/test_chat.py` covering `TC-1.1BE-02`: `message: ""`, `message: "   "`, 1,001-char `message`, `persona: "admin"`, missing required fields, `history` with 21 items, invalid `history[i].role` (`"system"`), empty/whitespace `history[i].content`, 1,001-char `history[i].content`, plus inclusive boundary passes for 1,000-char `message` and 20-item `history`

### Implementation for User Story 2

- [X] T011 [US2] Refine Pydantic v2 field validators in `ai_services/src/ai_services/portfolio/schemas.py` only if any T010 test reveals a gap in trimming, length checks, or `detail` field locations, ensuring all T010 tests pass with HTTP `422` pre-stream (depends on T010)

**Checkpoint**: User Stories 1 and 2 both pass independently (`TC-1.1BE-01`, `TC-1.1BE-02`).

---

## Phase 5: User Story 3 - Handle mid-stream cancellation and unexpected errors cleanly (Priority: P2)

**Goal**: Ensure mid-stream client disconnects stop the async generator cleanly with zero unhandled exceptions or tracebacks (`TC-1.1BE-03`), and unexpected post-header errors emit a single `error` SSE frame.

**Independent Test**: Abort a streaming request after the first `text_delta` frame and verify clean generator exit with zero error tracebacks logged; simulate an exception raised inside `iter_reply_chunks` mid-stream and verify a single `data: {"type":"error","message":"..."}` frame is emitted followed by clean stream termination.

### Tests for User Story 3 (Red First)

- [X] T012 [P] [US3] Add failing cancellation and mid-stream error tests in `ai_services/tests/portfolio/test_chat.py` covering `TC-1.1BE-03`: mid-stream client close/disconnect (asserting zero unhandled exceptions or `ERROR` tracebacks in `caplog`), disconnect before first chunk, and simulated exception mid-stream (asserting a single safe `{"type":"error","message":"..."}` SSE frame with no stack trace leaked and no trailing `done` frame)

### Implementation for User Story 3

- [X] T013 [US3] Add cooperative `await request.is_disconnected()` checks, `try ... except (asyncio.CancelledError, GeneratorExit)` clean exit, and safe `Exception` → `ErrorEvent` handling (logging server-side without crashing) in `ai_services/src/ai_services/portfolio/routers/chat.py` (depends on T008, T012)

**Checkpoint**: User Stories 1, 2, and 3 all pass independently (`TC-1.1BE-01`, `TC-1.1BE-02`, `TC-1.1BE-03`).

---

## Phase 6: User Story 4 - Verify service health (Priority: P2)

**Goal**: Expose `GET /health` returning HTTP `200` with `{"status": "ok"}` (`TC-1.1BE-04`).

**Independent Test**: Request `GET /health` and assert HTTP `200` and JSON body `{"status": "ok"}`.

### Tests for User Story 4 (Red First)

- [X] T014 [P] [US4] Write failing health check test in `ai_services/tests/portfolio/test_health.py` covering `TC-1.1BE-04` (`GET /health` returns HTTP `200` with `{"status": "ok"}`)

### Implementation for User Story 4

- [X] T015 [P] [US4] Implement `GET /health` router in `ai_services/src/ai_services/portfolio/routers/health.py` returning `HealthResponse(status="ok")` (depends on T004)
- [X] T016 [US4] Register the health router on `create_app()` in `ai_services/src/ai_services/portfolio/main.py` (depends on T005, T015)

**Checkpoint**: All 4 user stories are independently functional and pass `TC-1.1BE-01` through `TC-1.1BE-04`.

---

## Phase 7: Polish & Verification Gate

**Purpose**: Verify full quality gate compliance across tests, linting, and quickstart validation.

- [X] T017 Run `ai_services/.venv/Scripts/pytest.exe ai_services/tests -v` and confirm all tests pass with zero warnings/tracebacks on disconnect tests
- [X] T018 [P] Run `ai_services/.venv/Scripts/ruff.exe check ai_services/` and fix any lint or import-ordering issues
- [X] T019 Validate end-to-end smoke checks documented in `specs/004-portfolio-sse-chat/quickstart.md` (health, SSE stream, 422 error, CORS preflight)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 — **blocks all user story phases**.
- **Phase 3 (US1 — P1 MVP)**: Depends on Phase 2.
- **Phase 4 (US2 — P1)**: Depends on Phase 2 (and appends tests to `test_chat.py` after T006 to avoid file conflict).
- **Phase 5 (US3 — P2)**: Depends on Phase 3 (`routers/chat.py`).
- **Phase 6 (US4 — P2)**: Depends on Phase 2 — can run **in parallel** with US1/US2/US3 (separate router and test files).
- **Phase 7 (Polish)**: Depends on Phases 3–6.

### Parallel Opportunities

- `T001` and `T002` can run in parallel.
- `T003` (`config.py`) and `T004` (`schemas.py`) can run in parallel.
- `T006` (`test_chat.py`) and `T007` (`chat_stream.py`) can run in parallel.
- `T014` (`test_health.py`) and `T015` (`routers/health.py`) can run in parallel with US1–US3 implementation.
- `T017` (`pytest`) and `T018` (`ruff`) can run in parallel.

### Suggested Implementation Strategy

1. Complete **Phase 1 + Phase 2** (Setup & Foundational contracts).
2. Complete **Phase 3 (US1)** → verify MVP streaming (`TC-1.1BE-01`).
3. Complete **Phase 4 (US2)** → verify strict `422` validation (`TC-1.1BE-02`).
4. Complete **Phase 5 (US3)** → verify clean disconnects & `error` event (`TC-1.1BE-03`).
5. Complete **Phase 6 (US4)** → verify `GET /health` (`TC-1.1BE-04`).
6. Run **Phase 7** verification gate (`pytest` + `ruff` + quickstart smoke checks).
