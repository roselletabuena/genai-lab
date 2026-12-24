# Contract: `POST /api/chat` (GL-67 changes)

Request body, 422 errors, and success frames are unchanged (see `specs/008-adaptive-ui-blocks-sse/contracts/api.md`). Frames now come from a live model.

| Situation | Response |
| :-- | :-- |
| Success | 200 `text/event-stream`: `text_delta`+, `ui_block`*, one `follow_ups` (1-4), `done` |
| No credentials, or the model rejects before the first token | 503 `{"error": "llm_unavailable"}` with CORS headers |
| Failure after the first token | one `{"type":"error","message":"Stream interrupted due to an internal error."}` then end |
| Off-topic request | 200; refusal text, no `ui_block`, follow-ups about Roselle's work, `done` |

Model-facing format: prose, then `<<<BLOCKS>>>`, then `{"blocks": [...], "followUps": [...]}`.

Dependency: `get_llm()` in `portfolio/services/llm.py` returns a client exposing `async stream_text(system, turns)` (an async iterator of text chunks); `LLMUnavailable` maps to the 503.
