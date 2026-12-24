# Research: GL-69

- **Decision**: Add `chat-client.ts` (`streamChat`) on top of a new low-level `readChatFrames` in `chat-stream.ts`; keep `readChatStream` (validating wrapper) so existing tests pass. Rationale: the client contract passes the raw block, while the old reader validated.
- **Decision**: `streamChat` never throws and resolves on abort without calling handlers; the workspace checks `signal.aborted` after it resolves to run the Stop path. Alternative (throw AbortError) rejected: contract says no handler and no logging.
- **Decision**: Base URL read from `process.env.NEXT_PUBLIC_API_BASE_URL` in the client; the `apiUrl` prop is removed. e2e specs leave it unset and mock `**/api/chat`.
- **Decision**: `RuntimeChatMessage.error` becomes a `ChatError` object; the store already drops it before saving.
- **Decision**: Follow-ups held in workspace state only, so ChatStore v1 is untouched.
