# Research: GL-70 Ask AI new thread

- **Decision**: Extract `startThreadWithPrompt(prompt)` in `portfolio-chat-workspace.tsx` and have `handleAskAi` call it. Rationale: one place owns view switch plus `submitMessage(..., {newThread: true})`, so further prompt entry points cannot drift.
- **Decision**: Reuse the existing "keep" abort inside `submitMessage` for `newThread`. Alternative (discard) rejected: it would lose a visitor's partial reply.
- **Decision**: No store or API change. ChatStore v1 and `streamChat` are untouched.
