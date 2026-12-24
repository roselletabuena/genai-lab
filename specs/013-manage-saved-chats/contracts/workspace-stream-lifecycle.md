# Contract: Workspace stream lifecycle

- `abortActiveStream(mode: "keep" | "discard")`: `keep` aborts and lets the partial reply save; `discard` aborts and saves nothing.
- New chat (button or Cmd/Ctrl+K), Stop and thread switch use `keep`. Delete of the streaming thread and Clear history use `discard`.
- `useChatStore()` adds `deleteThread(threadId)` and `clearHistory()`.
- UI test ids: `new-chat-button`, `recent-chat-delete-<id>`, `clear-history`.
