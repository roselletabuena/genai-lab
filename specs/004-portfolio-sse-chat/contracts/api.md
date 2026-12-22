# API Contract: Portfolio SSE Chat Service

**Feature**: `004-portfolio-sse-chat` ([GL-60](https://the-three-devsketeers.atlassian.net/browse/GL-60))
**Base Path**: `/` (local default: `http://localhost:8000`)
**Authentication**: None (public browser-callable endpoint protected by strict CORS allowlist)

---

## CORS Policy

- **Allowed origins** (default, configurable via `CORS_ORIGINS` comma-separated env var):
  - `https://roselle.dev`
  - `https://www.roselle.dev`
  - `http://localhost:3000`
- **Allowed methods**: `GET`, `POST`, `OPTIONS`
- **Allowed headers**: `Content-Type`, `Accept`
- **Credentials**: `false`
- **Wildcard `*`**: Disallowed

---

## `POST /api/chat`

Streams a stateless assistant reply incrementally as Server-Sent Events (SSE).

### Request Headers

- `Content-Type: application/json`

### Request Body (`application/json`)

```json
{
  "message": "What AWS systems has Roselle built?",
  "persona": "developer",
  "history": [
    { "role": "user", "content": "Hi!" },
    { "role": "assistant", "content": "Hello! What would you like to explore?" }
  ]
}
```

- `message`: string, trimmed, 1–1000 chars (required)
- `persona`: `"recruiter" | "developer" | "client"` (required)
- `history`: array of `{ "role": "user" | "assistant", "content": string (trimmed, 1–1000 chars) }`, max 20 items (optional, defaults to `[]`)

### Success Response — `200 OK`

**Headers**:
- `Content-Type: text/event-stream; charset=utf-8`
- `Cache-Control: no-cache`
- `Connection: keep-alive`
- `X-Accel-Buffering: no`

**Body (SSE frames)**:

```text
data: {"type":"text_delta","delta":"As a developer lens, "}

data: {"type":"text_delta","delta":"here is a quick overview..."}

data: {"type":"done"}

```

**On mid-stream unexpected error**:

```text
data: {"type":"error","message":"Stream interrupted due to an internal error."}

```

### Validation Error Response — `422 Unprocessable Entity`

Returned before any stream is opened when request validation fails. Uses FastAPI's standard structured Pydantic v2 error shape:

```json
{
  "detail": [
    {
      "type": "value_error",
      "loc": ["body", "message"],
      "msg": "...",
      "input": ""
    }
  ]
}
```

---

## `GET /health`

Readiness probe for local development, containers, and orchestrators.

### Success Response — `200 OK`

```json
{
  "status": "ok"
}
```
