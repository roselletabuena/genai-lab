# Contract: `startThreadWithPrompt`

Internal workspace helper in `frontendv2/src/features/portfolio-chat/components/portfolio-chat-workspace.tsx`. No HTTP or stream contract changes.

`startThreadWithPrompt(prompt: string): void`

1. Calls `handleSelectView("chat")`.
2. Calls `submitMessage(prompt, activeLens, { newThread: true })`; any active stream is aborted with `keep`.

Callers: `handleAskAi` (passes `CAREER_OVERVIEW_PROMPT`).
