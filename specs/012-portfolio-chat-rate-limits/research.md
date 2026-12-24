# Research: Rate Limits and Daily Cap

- **Seam**: a `LimitStore` protocol with two operations (`record_visitor`, `increment_daily`); an in-memory store for tests and development, a DynamoDB store for production. Only the DynamoDB client is a boundary mock.
- **Sliding window**: one item per visitor holding the request times (ms) in the window, capped at the limit. Written with a version condition (`attribute_not_exists(pk)` or `version = :v`); on a lost race the read-decide-write repeats (max 5, then a store error, which is a 503).
- **Daily cap**: one `UpdateItem` with `ADD count :1` and condition `attribute_not_exists(pk) OR count < :cap`; a failed condition means the cap is reached.
- **Order**: a route dependency taking the validated `ChatRequest`, declared before `get_llm`; FastAPI skips it when the body is invalid, so 422s are never counted.
- **Errors**: `RateLimitExceeded` carries the error code and `Retry-After`; a registered handler returns top-level JSON so CORS applies. Store failures raise the existing `LLMUnavailable`. `Retry-After` is added to the CORS exposed headers.
- **Visitor address**: JSON `http.sourceIp` from `TRUST_PROXY_HEADER`, else `request.client.host`; hashed with SHA-256.
- **Infra**: the table belongs in infrastructure, which this run may not edit; see spec Assumptions.
