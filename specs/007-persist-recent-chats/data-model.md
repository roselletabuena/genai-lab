# Data Model: Automatic Browser Persistence & Recent Chats Restoration

**Feature**: `007-persist-recent-chats` | **Jira**: [GL-63](https://the-three-devsketeers.atlassian.net/browse/GL-63) | **Date**: 2026-12-24

All conversation persistence lives client-side in browser `localStorage` under a single versioned key. No backend database tables or server session state are introduced (`POST /api/chat` remains stateless).

## 1. Constants & Bounds

| Constant                 | Value                  | Requirement / Source                                                        |
| :----------------------- | :--------------------- | :-------------------------------------------------------------------------- |
| `CHAT_STORE_STORAGE_KEY` | `"roselle-chat-store"` | Canonical browser `localStorage` key (`FR-001`)                             |
| `CHAT_STORE_VERSION`     | `1`                    | Explicit schema version literal (`FR-001`, `AC2`)                           |
| `MAX_STORED_THREADS`     | `20`                   | Maximum persisted threads; oldest by `updatedAt` pruned (`FR-009`, `AC3`)   |
| `MAX_HISTORY_MESSAGES`   | `8`                    | Maximum prior messages sent in `POST /api/chat` `history` (`FR-011`, `AC4`) |
| `MAX_HISTORY_TURN_CHARS` | `1000`                 | Per-turn character limit on outgoing `history` items (`GL-60` contract)     |
| `MAX_THREAD_TITLE_CHARS` | `50`                   | Maximum display title length (with `"…"` suffix when truncated, `FR-003`)   |

## 2. Entities & Schemas

### `PersonaId` & `ChatRole`

```ts
export type PersonaId = "recruiter" | "developer" | "client"; // Shared with GL-62
export type ChatRole = "user" | "assistant";
```

### `PersistedChatMessage` (Durable Storage Record)

Validated via `PersistedChatMessageSchema` (Zod object; strips unknown properties):

| Field       | Type       | Constraints                                     | Description                              |
| :---------- | :--------- | :---------------------------------------------- | :--------------------------------------- |
| `id`        | `string`   | Non-empty (`min(1)`)                            | Stable unique message identifier         |
| `role`      | `ChatRole` | `"user" \| "assistant"`                         | Turn author                              |
| `content`   | `string`   | Trimmed non-empty (`trim().min(1)`)             | Full message text preserved locally      |
| `createdAt` | `number`   | Finite positive integer (`int().nonnegative()`) | Epoch milliseconds when turn was created |
| `persona?`  | `PersonaId` | Optional; invalid values are dropped | Lens the turn was asked under (keeps per-turn labels after a reload) |

### `RuntimeChatMessage` (In-Memory UI Record)

Extends `PersistedChatMessage` with ephemeral UI-only fields that are **never** written to `localStorage` (`FR-010`, `AC3`):

| Field          | Type             | Persisted?        | Description                                                |
| :------------- | :--------------- | :---------------- | :--------------------------------------------------------- |
| `id`           | `string`         | Yes               | Unique message identifier                                  |
| `role`         | `ChatRole`       | Yes               | `"user" \| "assistant"`                                    |
| `content`      | `string`         | Yes               | Current text (accumulated chunks or final reply)           |
| `createdAt`    | `number`         | Yes               | Epoch milliseconds                                         |
| `persona?`     | `PersonaId`      | Yes               | Lens the turn was asked under                              |
| `isStreaming?` | `boolean`        | **No (stripped)** | `true` while SSE `text_delta` chunks are actively arriving |
| `error?`       | `string \| null` | **No (stripped)** | Inline delivery/stream error message (`GL-69` AC4)         |

### `PersistedChatThread` (Durable Thread Record)

Validated via `PersistedChatThreadSchema`:

| Field       | Type                     | Constraints                                                                     | Description                                                               |
| :---------- | :----------------------- | :------------------------------------------------------------------------------ | :------------------------------------------------------------------------ |
| `id`        | `string`                 | Non-empty (`min(1)`)                                                            | Stable unique conversation thread identifier                              |
| `title`     | `string`                 | Trimmed non-empty (`1..60` chars)                                               | Derived automatically from first user message (`FR-003`)                  |
| `persona`   | `PersonaId`              | `"recruiter" \| "developer" \| "client"` (defaults to `"recruiter"` if omitted) | Last-used exploration lens for this thread (Clarification Q1, `FR-008`)   |
| `createdAt` | `number`                 | Finite non-negative integer                                                     | Epoch milliseconds when thread was first saved                            |
| `updatedAt` | `number`                 | Finite non-negative integer (`>= createdAt`)                                    | Epoch milliseconds of most recent saved turn (drives ordering & eviction) |
| `messages`  | `PersistedChatMessage[]` | `min(1)` durable messages                                                       | Chronological durable turns (oldest first)                                |

### `ChatStoreEnvelope` (Top-Level Versioned `localStorage` Payload)

Validated via `ChatStoreEnvelopeSchema`:

| Field     | Type                    | Constraints                                                 | Description                                                          |
| :-------- | :---------------------- | :---------------------------------------------------------- | :------------------------------------------------------------------- |
| `version` | `1`                     | `z.literal(CHAT_STORE_VERSION)`                             | Rejects outdated or future incompatible payloads (`{"version": 99}`) |
| `threads` | `PersistedChatThread[]` | Sorted by `updatedAt` desc, clamped to `<= 20` on load/save | Ordered saved threads for **Recent chats**                           |

### `OutgoingHistoryTurn` (Stateless Request Context Slice)

| Field     | Type       | Constraints                        | Description                                                         |
| :-------- | :--------- | :--------------------------------- | :------------------------------------------------------------------ |
| `role`    | `ChatRole` | `"user" \| "assistant"`            | Author of prior completed turn                                      |
| `content` | `string`   | Trimmed non-empty, `<= 1000` chars | Bounded content passed in `POST /api/chat` `history` (`<= 8` items) |

## 3. State Transitions

| Trigger                                                                                                           | Precondition                                                                   | Persistence Action                                                                                                                                                                      | UI & Active State Outcome                                                                                                                                  |
| :---------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial page load / browser reload                                                                                | Valid `version: 1` store in `localStorage`                                     | `readChatStore()` validates & normalizes threads (`<= 20`, sorted by `updatedAt` desc)                                                                                                  | `activeThreadId = null` (fresh empty chat canvas per Clarification Q3); **Recent chats** displays saved threads (`TC-1.3a-01`)                             |
| Initial page load / browser reload                                                                                | Missing key, malformed JSON (`"{bad"`), or invalid version (`{"version": 99}`) | `readChatStore()` catches error / fails Zod `safeParse` and returns `{ version: 1, threads: [] }`                                                                                       | Zero uncaught errors; **Recent chats** renders empty state (`TC-1.3a-02`)                                                                                  |
| Assistant reply finishes (`done`) or manually stopped with partial text (`content.trim().length > 0`) in new chat | `activeThreadId === null`                                                      | Create `PersistedChatThread` (title from 1st user message, `persona: activeLens`, transient fields stripped), prepend, sort by `updatedAt` desc, prune to `20`, write to `localStorage` | `activeThreadId` set to new thread ID; thread appears at top of **Recent chats** (`AC1`, `AC3`, Clarification Q2)                                          |
| Assistant reply finishes (`done`) or manually stopped with partial text in existing thread                        | `activeThreadId !== null`                                                      | Update matching thread's `messages`, `persona: activeLens`, and `updatedAt`, re-sort by `updatedAt` desc, write to `localStorage`                                                       | Existing thread updated in place and promoted to top of **Recent chats** (US1 / AC3)                                                                       |
| Turn fails or stops before any assistant text arrives                                                             | Stream error or `0` assistant chars                                            | **No write** to `localStorage` (Clarification Q2)                                                                                                                                       | Inline error banner stays ephemeral in current canvas (`GL-69` AC4); saved store untouched                                                                 |
| Saving a 21st distinct thread                                                                                     | `threads.length === 20`                                                        | Sort all 21 threads by `updatedAt` desc and slice first `20`                                                                                                                            | Oldest (`updatedAt` minimum) thread evicted; count stays `20` (`TC-1.3a-03`)                                                                               |
| Click thread `T` in **Recent chats**                                                                              | `T` exists in hydrated `threads`                                               | No storage write needed                                                                                                                                                                 | `activeThreadId = T.id`; `T.messages` restored to canvas; active lens set to `T.persona` (Clarification Q1); mobile drawer closes (`FR-008`, `TC-1.3a-01`) |
| Submit new question in active thread                                                                              | Active thread has `N` prior messages (e.g., `N = 12`)                          | `buildOutgoingHistory` takes last `min(N, 8)` completed durable messages prior to the new question                                                                                      | `POST /api/chat` receives `history.length <= 8` (`TC-1.3a-04`); canvas still shows full `N + 1` messages                                                   |

## 4. Validation & Transformation Invariants

1. **Title Derivation (`deriveThreadTitle`)**: Collapses internal whitespace (`/\s+/g` → `" "`), trims leading/trailing whitespace, returns `"New conversation"` fallback only if empty, and truncates strings longer than `50` code points to `49` characters + `"…"`.
2. **Transient Stripping (`toPersistedMessage` / `toPersistedThread`)**: Explicitly constructs `{ id, role, content, createdAt, persona? }`—omitting `isStreaming`, `error`, and any extraneous keys—and filters out incomplete/error-only placeholder messages whose trimmed `content` is empty.
3. **20-Thread Invariant**: Both `readChatStore` (defensive clamp if `localStorage` was manually edited to >20 items) and `upsertStoredThread` enforce `threads.length <= 20` sorted by `updatedAt` descending.
4. **8-Message Window Invariant**: `buildOutgoingHistory` never mutates source messages, excludes any message with `isStreaming === true`, `Boolean(error)`, or empty trimmed `content`, preserves chronological order (oldest → newest among the trailing 8), and slices `content` to `1,000` characters if needed.
