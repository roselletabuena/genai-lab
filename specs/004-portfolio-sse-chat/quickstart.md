# Quickstart Validation Guide: Portfolio SSE Chat Streaming

**Feature**: `004-portfolio-sse-chat` ([GL-60](https://the-three-devsketeers.atlassian.net/browse/GL-60))
**Related Docs**: [spec.md](./spec.md) | [data-model.md](./data-model.md) | [contracts/api.md](./contracts/api.md)

---

## Prerequisites

- Python `3.12+` and `uv` (or existing `ai_services/.venv`)
- Dependencies installed in editable mode:
  ```powershell
  uv pip install -e "ai_services/[dev]" --python ai_services/.venv/Scripts/python.exe
  ```

---

## 1. Automated Verification (Tests & Lint)

Run the `ai_services` test suite and linter:

```powershell
ai_services/.venv/Scripts/pytest.exe ai_services/tests -v
ai_services/.venv/Scripts/ruff.exe check ai_services/
```

**Expected outcome**:
- All unit and integration tests pass, covering `TC-1.1BE-01` (valid SSE stream), `TC-1.1BE-02` (422 validation errors), `TC-1.1BE-03` (clean disconnect abort with 0 tracebacks), and `TC-1.1BE-04` (`GET /health`).
- `ruff check` exits `0` with no errors.

---

## 2. Run the Service Locally

```powershell
ai_services/.venv/Scripts/uvicorn.exe ai_services.portfolio.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive OpenAPI docs: `http://localhost:8000/docs`

---

## 3. Manual Smoke Checks

### Health Check (`TC-1.1BE-04`)

```powershell
curl.exe -i http://localhost:8000/health
```

Expected: HTTP `200 OK`, body `{"status":"ok"}`.

### Valid SSE Stream (`TC-1.1BE-01`)

```powershell
curl.exe -N -X POST http://localhost:8000/api/chat `
  -H "Content-Type: application/json" `
  -d '{"message":"What AWS systems has Roselle built?","persona":"developer","history":[]}'
```

Expected: HTTP `200 OK`, `Content-Type: text/event-stream; charset=utf-8`, incremental `data: {"type":"text_delta","delta":"..."}` lines, ending with `data: {"type":"done"}`.

### Validation Error (`TC-1.1BE-02`)

```powershell
curl.exe -i -X POST http://localhost:8000/api/chat `
  -H "Content-Type: application/json" `
  -d '{"message":"","persona":"admin","history":[]}'
```

Expected: HTTP `422 Unprocessable Entity` with structured `detail` array identifying `message` and `persona`.

### Mid-Stream Disconnect (`TC-1.1BE-03`)

Start the streaming `curl.exe -N` command above and cancel it (`Ctrl+C`) after the first chunk arrives.

Expected: The `uvicorn` console logs zero unhandled exceptions or tracebacks.

### CORS Preflight

```powershell
curl.exe -i -X OPTIONS http://localhost:8000/api/chat `
  -H "Origin: https://roselle.dev" `
  -H "Access-Control-Request-Method: POST" `
  -H "Access-Control-Request-Headers: Content-Type"
```

Expected: HTTP `200 OK` with `access-control-allow-origin: https://roselle.dev`.
