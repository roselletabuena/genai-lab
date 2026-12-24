# Research: Manage Saved Chats

- **Discard vs keep**: the active request carries a `discarded` flag set only by delete/clear. The abort handler and the success path skip saving when it is set. Stop, New chat and thread switch keep saving partial replies.
- **Shortcut**: a `window` `keydown` listener (meta or ctrl + `k`) calls `preventDefault()` and starts a new chat. A window listener fires even when the composer input has focus.
- **Clear**: `localStorage.removeItem("roselle-chat-store")` only, so theme keys survive.
- **Alternative rejected**: a tombstone list of deleted ids. The discard flag is simpler and needs no persisted state.
