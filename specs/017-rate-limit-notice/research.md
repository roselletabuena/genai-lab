# Research: Friendly Rate-Limit Notice

- **Decision**: Reuse the `rate_limited` / `daily_cap` kinds from `chat-client.ts`; no client change needed. Rationale: the client already maps 429 bodies and never logs handled errors.
- **Decision**: Render the notice inside the existing assistant turn in place of the generic error text. Rationale: keeps history order and the transient `error` field.
- **Decision**: Buttons call the workspace's existing view handler. Rationale: one view setter (GL-72 contract).
- **Alternative rejected**: a toast or banner outside the thread; it would detach from the failed turn.
