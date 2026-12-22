# Feature Specification: Portfolio SSE Chat Streaming

**Feature Branch**: `feat/GL-60-portfolio-sse-chat`

**Created**: 2026-12-23

**Status**: Draft

**Jira**: [GL-60](https://the-three-devsketeers.atlassian.net/browse/GL-60) (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59))

**Input**: User description: "https://the-three-devsketeers.atlassian.net/browse/GL-60" — 1.1 BE [Portfolio] Stream SSE chat replies from FastAPI

## Clarifications

### Session 2026-12-23

- Q: What validation bounds should apply to items in the `history` array on `POST /api/chat`? → A: Max 20 turns; `role` restricted to `"user"` or `"assistant"`; non-empty `content` (trimmed) up to `1000` characters per turn.
- Q: Should `POST /api/chat` accept unauthenticated cross-origin requests directly from the browser via a CORS allowlist, or require an internal API key header? → A: Public browser-callable endpoint protected by a strict CORS allowlist (`https://roselle.dev`, `https://www.roselle.dev`, and env-configured local origins); no internal API key required.
- Q: Should the deterministic stub reply streamed by `POST /api/chat` before `1.6 BE` vary slightly by `persona` or return one fixed message for all personas? → A: Return lightweight persona-specific deterministic stub text tailored to each of `recruiter`, `developer`, and `client`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Stream a chat reply progressively (Priority: P1)

A portfolio visitor (via the web client) submits a question with their selected exploration lens and optional prior conversation turns, and receives the assistant's reply incrementally as a live stream of text chunks until a clear completion signal arrives.

**Why this priority**: Progressive streaming is the core value proposition of this story. It unblocks the frontend chat experience (`GL-69`) and downstream structured response blocks (`GL-64`).

**Independent Test**: Can be fully tested by sending a valid chat request containing a message, a valid persona, and an empty conversation history, then verifying the response arrives with streaming content type, incremental text chunk events, and a terminal completion event.

**Acceptance Scenarios**:

1. **Given** the service is running and a client submits a valid chat request with message `"What AWS systems has Roselle built?"`, persona `"developer"`, and empty history `[]`, **When** the request is processed, **Then** the service responds with HTTP `200`, `Content-Type: text/event-stream`, one or more incremental `text_delta` event frames containing text chunks (`{"type":"text_delta","delta":"..."}`), and a final terminal `done` event frame (`{"type":"done"}`).
2. **Given** a client submits a valid chat request using any supported persona (`"recruiter"`, `"developer"`, or `"client"`) with prior conversation turns in `history`, **When** the request is processed, **Then** the request is accepted and streams persona-appropriate `text_delta` frames followed by a terminal `done` frame.
3. **Given** the client originates from an allowed portfolio domain (e.g., `roselle.dev` or configured local development origins), **When** the client performs a cross-origin request or preflight, **Then** the service permits the cross-origin streaming request.

---

### User Story 2 - Reject invalid chat requests with clear field errors (Priority: P1)

When a client submits a malformed or out-of-bounds chat payload, the service immediately rejects the request before opening any response stream and returns structured validation error details identifying which field(s) failed and why.

**Why this priority**: Strict boundary validation protects the service from empty, oversized, or unauthorized inputs and gives frontend callers reliable, machine-readable feedback (Constitution Principle III).

**Independent Test**: Can be fully tested by sending requests with an empty message, a message exceeding 1,000 characters, or an unsupported persona, and asserting HTTP `422` with structured field-level error details.

**Acceptance Scenarios**:

1. **Given** the service is running, **When** a client submits a chat request with an empty message (`""`), **Then** the service rejects the request with HTTP `422` and structured field error details pointing to `message`.
2. **Given** the service is running, **When** a client submits a chat request with a message longer than `1000` characters, **Then** the service rejects the request with HTTP `422` and structured field error details pointing to `message`.
3. **Given** the service is running, **When** a client submits a chat request with an unsupported persona such as `"admin"`, **Then** the service rejects the request with HTTP `422` and structured field error details pointing to `persona`.
4. **Given** the service is running, **When** a client submits a request missing required fields or containing invalid history item structure, **Then** the service rejects the request with HTTP `422` and structured field error details.

---

### User Story 3 - Handle mid-stream cancellation and unexpected errors cleanly (Priority: P2)

When a visitor clicks Stop or closes their browser tab mid-response, the server detects the disconnection and halts stream generation cleanly without raising unhandled exceptions or leaving error tracebacks in logs. If an internal streaming failure occurs during generation, the stream emits a structured error event rather than dropping silently.

**Why this priority**: Clean cancellation is required so frontend Stop controls (`GL-69`) and normal browser navigation never degrade service stability or flood logs with false errors.

**Independent Test**: Can be fully tested by opening a streaming chat request, aborting the client connection after receiving the first chunk(s), and verifying the stream generator terminates cleanly with zero unhandled server exceptions or tracebacks.

**Acceptance Scenarios**:

1. **Given** a chat response stream is actively delivering `text_delta` frames, **When** the client aborts or closes the connection mid-stream, **Then** the stream producer exits cleanly and zero unhandled exceptions or tracebacks are recorded in logs.
2. **Given** an unexpected error occurs during stream generation after the HTTP `200` stream has started, **When** the failure is caught by the streaming handler, **Then** the service emits an `error` event frame (`{"type":"error",...}`) and terminates the stream cleanly without crashing the server.

---

### User Story 4 - Verify service health (Priority: P2)

An orchestrator, uptime monitor, or developer can probe the service health endpoint to confirm the service is up and able to accept requests.

**Why this priority**: Health checks are essential for local development readiness, container orchestration, and deployment verification.

**Independent Test**: Can be fully tested by calling the health endpoint and asserting HTTP `200` with `{"status": "ok"}`.

**Acceptance Scenarios**:

1. **Given** the service is running, **When** a caller requests `GET /health`, **Then** the service responds with HTTP `200` and JSON body `{"status": "ok"}`.

---

### Edge Cases

- What happens when `message` contains only whitespace characters (e.g., `"   "`)? It MUST be treated as invalid/empty and rejected with HTTP `422` and field error details on `message`.
- What happens when `message` is exactly `1000` characters long? It is at the inclusive boundary and MUST be accepted and streamed normally.
- What happens when `message` is `1001` characters long? It exceeds the boundary and MUST be rejected with HTTP `422`.
- What happens when `history` exceeds `20` turns, contains a role outside `{"user", "assistant"}`, or has an empty/whitespace-only or `> 1000`-character `content` value? The request MUST be rejected with HTTP `422` and structured field error details on `history`.
- What happens when `history` is omitted versus explicitly `[]`? An empty list is valid; omitting `history` defaults to an empty conversation history so simple requests remain ergonomic.
- What happens when a client disconnects before the first chunk is emitted? The stream exits cleanly without writing to a closed connection or raising an unhandled exception.
- What happens when a client sends a request from an unconfigured cross-origin domain? The service does not grant cross-origin permission to unlisted origins.
- What happens when a stream finishes normally? The `done` frame is emitted exactly once as the final event; no `text_delta` frames follow `done`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The service MUST expose a stateless `POST /api/chat` endpoint that accepts JSON payloads containing `message`, `persona`, and `history`.
- **FR-002**: The service MUST validate `message` as a non-empty string after trimming whitespace, with a maximum length of `1000` characters.
- **FR-003**: The service MUST validate `persona` against the supported exploration lenses: `"recruiter"`, `"developer"`, and `"client"`.
- **FR-004**: The service MUST accept `history` as a list of at most `20` prior conversation turns (defaulting to an empty list when omitted), where each turn has a `role` in `{"user", "assistant"}` and a non-empty trimmed `content` string of at most `1000` characters.
- **FR-005**: The service MUST reject any request failing validation with HTTP `422` and structured field-level error details before opening a response stream.
- **FR-006**: For valid requests, `POST /api/chat` MUST respond with HTTP `200`, `Content-Type: text/event-stream`, and cache/buffering headers appropriate for real-time streaming.
- **FR-007**: Each stream event MUST be formatted as a Server-Sent Event frame (`data: <json>\n\n`) using one of three discriminated event shapes:
  - `text_delta`: `{"type": "text_delta", "delta": "<text chunk>"}`
  - `done`: `{"type": "done"}`
  - `error`: `{"type": "error", "message": "<error summary>"}`
- **FR-008**: The stream MUST emit one or more `text_delta` frames for a valid request and terminate with a single `done` frame upon normal completion.
- **FR-009**: The service MUST handle client disconnects and mid-stream aborts gracefully, stopping the stream generator without raising unhandled exceptions or emitting unhandled tracebacks.
- **FR-010**: The service MUST allow unauthenticated browser requests to `POST /api/chat` (no internal API key required) and MUST configure cross-origin resource sharing (CORS) with a strict allowlist covering `https://roselle.dev`, `https://www.roselle.dev`, and environment-configured local development origins (no wildcard `*`).
- **FR-011**: The service MUST expose a `GET /health` endpoint that returns HTTP `200` with `{"status": "ok"}`.
- **FR-012**: Because the endpoint is stateless, the service MUST NOT persist conversation state server-side between requests.
- **FR-013**: In the absence of live LLM orchestration (explicitly out of scope for this story), the service MUST produce deterministic, incremental, persona-specific stub text chunks (distinct for `"recruiter"`, `"developer"`, and `"client"`) so downstream frontend integration (`GL-69`), lens switching (`GL-62`), and streaming cancellation can be verified end to end.

### Key Entities

- **ChatRequest**: Incoming stateless chat turn payload containing:
  - `message`: The visitor's current question (trimmed non-empty text, max 1,000 characters).
  - `persona`: Selected exploration lens (`recruiter`, `developer`, or `client`).
  - `history`: Ordered list of prior `ChatMessage` entries representing conversation context (defaults to empty list).
- **ChatMessage**: A single prior turn in `history`, containing `role` (`"user"` or `"assistant"`) and `content` (trimmed non-empty text, max 1,000 characters).
- **StreamEvent**: Discriminated SSE payload emitted during response streaming:
  - `text_delta`: Incremental fragment of the assistant reply (`delta`).
  - `done`: Terminal marker indicating successful stream completion.
  - `error`: Terminal marker carrying a safe, human-readable error message when streaming fails after headers are sent.
- **HealthStatus**: Simple readiness payload (`status: "ok"`) returned by `GET /health`.

### Traceability to Jira Test Cases

| Jira Test Case | AC | Spec Coverage |
| --- | --- | --- |
| `TC-1.1BE-01` | AC1 | User Story 1, FR-001, FR-006, FR-007, FR-008 |
| `TC-1.1BE-02` | AC2 | User Story 2, FR-002, FR-003, FR-005 |
| `TC-1.1BE-03` | AC3 | User Story 3, FR-009 |
| `TC-1.1BE-04` | AC4 | User Story 4, FR-011 |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of valid `POST /api/chat` requests return HTTP `200` with `text/event-stream` headers, deliver multiple incremental `text_delta` frames before completion, and conclude with exactly one `done` frame.
- **SC-002**: 100% of invalid payloads (empty/whitespace message, message > 1,000 characters, unsupported persona, malformed history) are rejected with HTTP `422` and structured field-level error details, with zero stream frames emitted.
- **SC-003**: 100% of simulated mid-stream client disconnects terminate the response generator cleanly with 0 unhandled server exceptions and 0 error tracebacks in logs.
- **SC-004**: `GET /health` returns HTTP `200` with `{"status": "ok"}` on 100% of probes while the service is running.
- **SC-005**: The first `text_delta` frame for a valid request is delivered without waiting for the entire reply to finish buffering (time to first chunk < 500ms in local/test runs).
- **SC-006**: Cross-origin requests from `roselle.dev` succeed without CORS rejections, enabling direct integration by `GL-69` (`1.1b FE`).

## Assumptions

- **Persona identifiers**: The three supported exploration lenses are `"recruiter"`, `"developer"`, and `"client"`, aligned with sibling story `GL-62` (`1.2 FE [Portfolio] Select an exploration lens inline and switch anytime`).
- **Response generation scope**: Live LLM / LangGraph orchestration is explicitly out of scope (`1.6 BE`), and structured Adaptive UI block schemas are explicitly out of scope (`GL-64` / `1.4 BE`). This story delivers deterministic streamed text chunks to establish and verify the streaming contract end to end.
- **Conversation history**: Clients supply prior conversation context in the `history` array (stateless server design). Exact turn role values default to `"user"` and `"assistant"`.
- **Origin & access configuration**: `POST /api/chat` is publicly callable from allowed browser origins (`https://roselle.dev`, `https://www.roselle.dev`, and env-configured local origins such as `http://localhost:3000`) without an `x-internal-api-key` header. Per-visitor rate limits and daily spend caps are handled in sibling story `GL-73` (`1.6b BE`) and are out of scope for `GL-60`.
- **Downstream Consumers**: This specification defines the streaming contract consumed by `GL-69` (`1.1b FE`) and extended by `GL-64` (`1.4 BE`).
