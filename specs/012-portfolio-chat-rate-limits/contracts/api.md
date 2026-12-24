# Contract: `POST /api/chat` limit responses (GL-73)

Order: body validation (422) -> per-visitor check -> daily cap -> model. Request and success frames are unchanged.

| Situation | Response |
| :-- | :-- |
| Visitor over the window limit | 429 `{"error": "rate_limit_exceeded"}`, `Retry-After: <int >= 1>` |
| Daily cap used | 429 `{"error": "daily_cap_reached"}`, `Retry-After: <seconds to 00:00 UTC>` |
| Counter store failure or missing table outside development | 503 `{"error": "llm_unavailable"}` |

All carry CORS headers for allowed origins; `Retry-After` is in `Access-Control-Expose-Headers`.
