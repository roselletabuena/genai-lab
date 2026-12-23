# Storage, UI & Integration Contract: Persist & Restore Recent Chats

**Feature**: `007-persist-recent-chats` | **Jira**: [GL-63](https://the-three-devsketeers.atlassian.net/browse/GL-63) | **Date**: 2026-12-24

This contract defines the browser `localStorage` envelope, pure `ChatStore` API, `RecentChatsList` UI/accessibility surface, `WorkspaceShell` sidebar integration slot, and `POST /api/chat` outgoing history contract verified by `TC-1.3a-01` through `TC-1.3a-04`.

## 1. Module Public Exports (`@/features/portfolio-chat`)

| Export                       | Kind             | Responsibility                                                                                                                |
| :--------------------------- | :--------------- | :---------------------------------------------------------------------------------------------------------------------------- |
| `CHAT_STORE_STORAGE_KEY`     | Constant         | `"roselle-chat-store"`                                                                                                        |
| `CHAT_STORE_VERSION`         | Constant         | `1`                                                                                                                           |
| `MAX_STORED_THREADS`         | Constant         | `20`                                                                                                                          |
| `MAX_HISTORY_MESSAGES`       | Constant         | `8`                                                                                                                           |
| `PersistedChatMessageSchema` | Zod Schema       | Validates durable `{ id, role, content, createdAt, persona? }` and strips transient keys                                                |
| `PersistedChatThreadSchema`  | Zod Schema       | Validates durable `{ id, title, persona, createdAt, updatedAt, messages }`                                                    |
| `ChatStoreEnvelopeSchema`    | Zod Schema       | Validates `{ version: 1, threads: PersistedChatThread[] }`                                                                    |
| `deriveThreadTitle`          | Pure Function    | Derives trimmed, single-line `<= 50`-char title from opening user message                                                     |
| `toPersistedMessage`         | Pure Function    | Strips `isStreaming`, `error`, and unknown runtime fields from a message                                                      |
| `toPersistedThread`          | Pure Function    | Produces a clean `PersistedChatThread` from runtime thread state                                                              |
| `readChatStore`              | Pure/Storage Fn  | Reads & Zod-validates `localStorage`; returns `{ version: 1, threads: [] }` on any failure (`TC-1.3a-02`)                     |
| `writeChatStore`             | Pure/Storage Fn  | Writes versioned envelope safely (`try/catch` for quota/privacy restrictions)                                                 |
| `upsertStoredThread`         | Pure/Storage Fn  | Inserts/updates a thread, strips transient fields, sorts by `updatedAt` desc, prunes to `20`, and persists (`TC-1.3a-03`)     |
| `buildOutgoingHistory`       | Pure Function    | Returns at most the last `8` completed `{ role, content }` turns (`<= 1000` chars each) in chronological order (`TC-1.3a-04`) |
| `useChatStore`               | Client Hook      | Hydrates `threads` post-mount, manages `activeThreadId` (starts `null` on reload), `saveCompletedTurn`, and `selectThread`    |
| `RecentChatsList`            | Client Component | Renders **Recent chats** sidebar section, active thread state, and empty state                                                |

## 2. Browser `localStorage` Wire Contract (`"roselle-chat-store"`)

```json
{
  "version": 1,
  "threads": [
    {
      "id": "thread_01j...",
      "title": "What AWS systems has Roselle built?",
      "persona": "developer",
      "createdAt": 1798041600000,
      "updatedAt": 1798041605000,
      "messages": [
        {
          "id": "msg_01",
          "role": "user",
          "content": "What AWS systems has Roselle built?",
          "createdAt": 1798041600000
        },
        {
          "id": "msg_02",
          "role": "assistant",
          "content": "Roselle has architected serverless event-driven systems on AWS...",
          "createdAt": 1798041605000
        }
      ]
    }
  ]
}
```

**Contract Guarantees**:

- `version` MUST equal `1`. Any non-JSON string (`"{bad"`) or unsupported version (`{"version": 99}`) resolves to `{ version: 1, threads: [] }` without throwing.
- `threads.length` MUST NEVER exceed `20`.
- Neither thread objects nor message objects in `localStorage` may ever contain `isStreaming` or `error` keys.

## 3. Component & Shell Slot Contracts

### `WorkspaceShell` Backward-Compatible Sidebar Render Context (`@/features/workspace-shell`)

```ts
export interface WorkspaceSidebarRenderContext {
  isCollapsed: boolean;
  closeMobileDrawer: () => void;
}

export interface WorkspaceShellProps {
  children: React.ReactNode;
  headerContent?: React.ReactNode;
  sidebarContent?: React.ReactNode | ((context: WorkspaceSidebarRenderContext) => React.ReactNode);
}
```

- Passing a plain `React.ReactNode` works identically to `GL-61`.
- Passing a render function enables `RecentChatsList` to call `closeMobileDrawer()` when a visitor taps a saved thread on `<768px` mobile viewports (`FR-008`).

### `RecentChatsListProps`

```ts
export interface RecentChatsListProps {
  threads: readonly PersistedChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
}
```

## 4. Outgoing `POST /api/chat` Payload Contract (Stateless 8-Message Window)

When sending a new message `M` in a thread that already has `K` completed messages (`m_1 .. m_K`):

```json
{
  "message": "<M>",
  "persona": "recruiter" | "developer" | "client",
  "history": [
    { "role": "user" | "assistant", "content": "<m_{max(1, K-7)}>" },
    "...at most 8 completed prior messages in chronological order..."
  ]
}
```

- `history` MUST NOT include `M` itself (which is sent in `message`), any in-flight `isStreaming` placeholder, or any failed zero-reply turn.
- `history.length` MUST always satisfy `0 <= history.length <= 8` (`TC-1.3a-04`).

## 5. DOM & Accessibility Contract (Used by `TC-1.3a-01` – `TC-1.3a-04`)

| Element / Control    | Required Attribute / Behavior                                                                                    | Notes                                                                                                                                             |
| :------------------- | :--------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ |
| Recent chats section | `<section aria-labelledby="recent-chats-heading" data-testid="recent-chats-section">`                            | Rendered inside expanded desktop sidebar (`264px`) and mobile drawer                                                                              |
| Section heading      | `<h2 id="recent-chats-heading">Recent chats</h2>`                                                                | Exact visible heading `"Recent chats"` (`AC1`)                                                                                                    |
| Empty state message  | `data-testid="recent-chats-empty"`                                                                               | Visible when `threads.length === 0` (including after corrupted storage recovery in `TC-1.3a-02`)                                                  |
| Thread list          | `<ul data-testid="recent-chats-list">`                                                                           | Ordered `updatedAt` descending (`<= 20` items)                                                                                                    |
| Thread select button | `<button type="button" data-testid="recent-chat-item-{thread.id}" aria-current={isActive ? "true" : undefined}>` | Single-line truncated title (`truncate`), keyboard activatable (`Enter`/`Space`), visible `:focus-visible` ring in Light & Dark themes (`FR-012`) |
