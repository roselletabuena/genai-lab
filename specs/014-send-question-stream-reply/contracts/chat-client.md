# Contract: `streamChat`

`streamChat(request: ChatRequest, handlers, signal: AbortSignal): Promise<void>` in `frontendv2/src/features/portfolio-chat/chat-client.ts`.

Handlers: `onTextDelta(delta)`, `onBlock(raw)`, `onFollowUps(prompts)`, `onDone()`, `onError(ChatError)`.

- URL: `${NEXT_PUBLIC_API_BASE_URL minus trailing slashes}/api/chat`, POST JSON.
- 429 with body `{error:'daily_cap_reached'}` → `daily_cap`; any other 429 or unparseable body → `rate_limited`; other non-2xx → `http` with status; fetch rejection → `network`; error frame, read failure, or end without done/error → `stream`.
- Frames: `text_delta`, `ui_block`, `follow_ups`, `done`, `error`; unknown types ignored.
- Aborted: no handler called, nothing logged. Otherwise exactly one of `onDone`/`onError`.
