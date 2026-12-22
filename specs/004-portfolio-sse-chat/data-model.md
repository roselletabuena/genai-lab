# Data Model: Portfolio SSE Chat Streaming

**Feature**: `004-portfolio-sse-chat` ([GL-60](https://the-three-devsketeers.atlassian.net/browse/GL-60))
**Date**: 2026-12-23

This service is **stateless** — no database tables or server-side session storage are introduced. All entities below represent strict HTTP and SSE boundary contracts validated with Pydantic v2.

---

## Enums / Literals

| Name | Allowed Values | Notes |
| --- | --- | --- |
| `Persona` | `"recruiter"`, `"developer"`, `"client"` | Matches portfolio exploration lenses in `GL-62` |
| `MessageRole` | `"user"`, `"assistant"` | Speaker role for prior conversation turns |

---

## Entities

### `ChatMessage`

Represents a single prior turn supplied in `ChatRequest.history`.

| Field | Type | Required | Constraints |
| --- | --- | --- | --- |
| `role` | `MessageRole` | Yes | Must be `"user"` or `"assistant"` |
| `content` | `string` | Yes | Trimmed before length check; non-empty (`min_length=1`), `max_length=1000` |

### `ChatRequest`

Incoming JSON body for `POST /api/chat`.

| Field | Type | Required | Default | Constraints |
| --- | --- | --- | --- | --- |
| `message` | `string` | Yes | — | Trimmed before length check; non-empty (`min_length=1`), `max_length=1000` |
| `persona` | `Persona` | Yes | — | Must be `"recruiter"`, `"developer"`, or `"client"` |
| `history` | `list[ChatMessage]` | No | `[]` | `max_length=20` items |

**Validation behavior**:
- Whitespace-only `message` or `history[i].content` (e.g., `"   "`) is stripped to `""` and rejected with HTTP `422`.
- `message` of length `1000` (after trim) is accepted; `1001` is rejected with HTTP `422`.
- `history` with `20` valid items is accepted; `21` items is rejected with HTTP `422`.
- Any invalid `persona` (e.g., `"admin"`) or `role` (e.g., `"system"`) is rejected with HTTP `422`.

### `StreamEvent` (Discriminated Union)

Every SSE frame emitted by `POST /api/chat` serializes one of these three schemas as JSON in `data: <json>\n\n`:

#### `TextDeltaEvent`

| Field | Type | Required | Value / Constraints |
| --- | --- | --- | --- |
| `type` | `Literal["text_delta"]` | Yes | `"text_delta"` |
| `delta` | `string` | Yes | Non-empty incremental text chunk |

#### `DoneEvent`

| Field | Type | Required | Value / Constraints |
| --- | --- | --- | --- |
| `type` | `Literal["done"]` | Yes | `"done"` |

#### `ErrorEvent`

| Field | Type | Required | Value / Constraints |
| --- | --- | --- | --- |
| `type` | `Literal["error"]` | Yes | `"error"` |
| `message` | `string` | Yes | Safe, human-readable error summary (no stack traces) |

### `HealthResponse`

Response payload for `GET /health`.

| Field | Type | Required | Value |
| --- | --- | --- | --- |
| `status` | `Literal["ok"]` | Yes | `"ok"` |

---

## Stream State Transitions

```text
[Request Received]
       │
       ├── Invalid payload ──► HTTP 422 JSON (no stream opened)
       │
       └── Valid payload ────► HTTP 200 (text/event-stream)
                                    │
                                    ▼
                           [Streaming text_delta*]
                               ├── Client disconnects ──► Generator exits cleanly (no traceback)
                               ├── Unexpected error ────► Emit {"type":"error","message":"..."} ──► [Closed]
                               └── Completed ───────────► Emit {"type":"done"} (exactly once) ──► [Closed]
```
