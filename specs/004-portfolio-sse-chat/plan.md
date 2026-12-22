# Implementation Plan: Portfolio SSE Chat Streaming

**Branch**: `feat/GL-60-portfolio-sse-chat` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-portfolio-sse-chat/spec.md`

**Jira**: [GL-60](https://the-three-devsketeers.atlassian.net/browse/GL-60) (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59))

## Summary

Implement the stateless FastAPI SSE streaming chat endpoint (`POST /api/chat`) and readiness probe (`GET /health`) inside the existing `ai_services/` Python 3.12 package. Requests are validated strictly with Pydantic v2 (`message` trimmed 1–1,000 chars, `persona` in `{"recruiter", "developer", "client"}`, optional `history` up to 20 turns of `{"user" | "assistant", content}`). Valid requests return `text/event-stream` with incremental persona-specific deterministic `text_delta` frames ending in a single `done` frame (or `error` frame on mid-stream failure), clean mid-stream client disconnect handling with zero unhandled tracebacks, and strict CORS allowlisting for `roselle.dev`, `www.roselle.dev`, and env-configured local origins (no `x-internal-api-key` required).

## Technical Context

**Language/Version**: Python 3.12+ (`ai_services/pyproject.toml`)

**Primary Dependencies**: `fastapi>=0.115.0`, `pydantic>=2.7.0`, `pydantic-settings>=2.3.0`, `uvicorn[standard]>=0.30.0`

**Storage**: N/A (stateless service; no database or session persistence)

**Testing**: `pytest>=8.0.0`, `pytest-asyncio>=0.24.0`, `httpx>=0.27.0` (ASGI `ASGITransport`), `ruff>=0.4.0`

**Target Platform**: Local development (`uvicorn`) and AWS Lambda / HTTP container deployment (via existing monorepo `ai_services` package)

**Project Type**: Python FastAPI web service (`ai_services/src/ai_services/portfolio/`)

**Performance Goals**: First `text_delta` chunk delivered in `< 500ms` in local/test runs (`SC-005`)

**Constraints**: Strict Pydantic v2 boundary validation (HTTP `422` pre-stream), strict CORS allowlist (no wildcard `*`), stateless execution, zero unhandled tracebacks on mid-stream disconnect

**Scale/Scope**: Single portfolio chat streaming endpoint (`POST /api/chat`) + health endpoint (`GET /health`). Out of scope: Adaptive UI block schemas (`GL-64`), live LangGraph LLM calls (`1.6 BE`), rate limiting/spend caps (`GL-73`).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
| --- | --- | --- |
| I. TDD at Public Seams (NON-NEGOTIABLE) | PASS | Tests will be written red-first against the FastAPI HTTP/SSE public surface (`POST /api/chat`, `GET /health`, CORS preflight) using `httpx.AsyncClient` + `ASGITransport`. All 4 Jira TCs (`TC-1.1BE-01`–`04`) map directly to test cases. |
| II. Isolated Worktrees & Zero Main Contamination | PASS | Implementation will occur in an isolated git worktree branched off latest `origin/main` named `feat/GL-60-portfolio-sse-chat`. |
| III. Strict Schema Validation & Contract Boundaries | PASS | Pydantic v2 strictly validates `ChatRequest`, `ChatMessage`, `Persona`, `MessageRole`, and emits typed `StreamEvent` frames (`text_delta`, `done`, `error`). Validation failures return HTTP `422` pre-stream. (Constitution mentions Zod for the TS backend; Pydantic v2 is the canonical equivalent specified by `GL-60` for the Python FastAPI service.) |
| IV. Atomic Commits & Jira Traceability | PASS | Commits will follow `<type>(portfolio): [GL-60] <imperative subject>` in single-purpose logical units. |
| V. Cloud-Native & LocalStack Parity | PASS | Runs locally with zero cloud credentials via `uvicorn`. No AWS resources required for `GL-60`. |

**Post-Design Re-Check**: All 5 gates pass cleanly with no unjustified violations.

## Project Structure

### Documentation (this feature)

```text
specs/004-portfolio-sse-chat/
├── plan.md              # This file (/speckit-plan output)
├── spec.md              # Feature specification (/speckit-specify + /speckit-clarify)
├── research.md          # Phase 0 design decisions
├── data-model.md        # Phase 1 Pydantic entities & stream state machine
├── quickstart.md        # Phase 1 runnable validation & smoke test guide
├── contracts/
│   └── api.md           # Phase 1 HTTP/SSE/CORS contract
└── checklists/
    └── requirements.md  # Spec quality checklist (16/16 passing)
```

### Source Code (repository root)

```text
ai_services/
├── .env.example                                  # Already defines CORS_ORIGINS; verify defaults match
├── pyproject.toml                                # Existing package config (no new deps required)
├── src/
│   └── ai_services/
│       └── portfolio/
│           ├── __init__.py                       # Existing
│           ├── main.py                           # Update: create_app() factory, CORS, router registration
│           ├── config.py                         # New: pydantic-settings (APP_ENV, HOST, PORT, CORS_ORIGINS)
│           ├── schemas.py                        # New: ChatRequest, ChatMessage, StreamEvent, HealthResponse
│           ├── routers/
│           │   ├── __init__.py                   # New
│           │   ├── health.py                     # New: GET /health
│           │   └── chat.py                       # New: POST /api/chat SSE endpoint & disconnect handling
│           └── services/
│               ├── __init__.py                   # New
│               └── chat_stream.py                # New: persona-specific deterministic stub chunk generator
└── tests/
    ├── __init__.py                               # Existing
    └── portfolio/
        ├── __init__.py                           # New
        ├── test_health.py                        # New: TC-1.1BE-04
        └── test_chat.py                          # New: TC-1.1BE-01, TC-1.1BE-02, TC-1.1BE-03, CORS, edge cases
```

**Structure Decision**: Extends the existing `ai_services/src/ai_services/portfolio/` FastAPI package with clean separation between configuration (`config.py`), boundary contracts (`schemas.py`), HTTP/SSE transport (`routers/`), and reply generation (`services/chat_stream.py`), keeping `ai_services.portfolio.main:app` intact as the ASGI entrypoint.

## Complexity Tracking

No Constitution violations require justification.
