# Data Model: Manage Saved Chats

No persisted fields are added. Storage key `roselle-chat-store` stays at version 1.

- `removeThread(threads, id)`: pure filter.
- `deleteStoredThread(id, storage?)`: reads, removes the thread, rewrites the envelope.
- `clearChatStore(storage?)`: removes the key; returns `false` when storage is missing or throws.
- Workspace-only `ActiveRequest { threadId, controller, discarded }` (never persisted).
