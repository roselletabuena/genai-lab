# Phase 0 Research: Automatic Browser Persistence & Recent Chats Restoration

**Feature**: `007-persist-recent-chats` | **Jira**: [GL-63](https://the-three-devsketeers.atlassian.net/browse/GL-63) | **Date**: 2026-12-24

## R1. Versioned `localStorage` Envelope & Zod Boundary Validation

- **Decision**: Persist conversations under the canonical browser storage key `"roselle-chat-store"` in a versioned envelope `{ version: 1, threads: PersistedChatThread[] }`, validated at load time with `zod@^4.3.6` (`safeParse`). If the key is absent, `JSON.parse` fails (e.g., `"{bad"`), `version !== 1` (e.g., `{"version": 99}`), or any nested thread/message violates schema bounds, `readChatStore()` silently falls back to `{ version: 1, threads: [] }` with zero uncaught errors and overwrites the invalid entry on the next successful conversation save.
- **Rationale**: Directly satisfies Constitution Principle III (_Strict Schema Validation & Contract Boundaries_) and Jira `GL-63` `AC2` / `TC-1.3a-02`. Standardizing on `zod@^4.3.6` (installed in `frontendv2/` via `npm install --no-workspaces zod@^4.3.6`) matches the exact Zod version already used in `backend/` and `frontend/` and prepares `frontendv2/` for `GL-65` (_Render Zod-validated career Adaptive UI blocks_).
- **Alternatives considered**:
  - _Manual `typeof` runtime guards_: Verbose and fragile for nested arrays/timestamps; diverges from Constitution Principle III and `GL-63`'s explicit Zod validation requirement.
  - _IndexedDB_: Unnecessary async complexity for `<= 20` compact text threads; harder to test deterministically with synchronous storage mocks in `node:test`.

## R2. Transient Runtime Field Stripping (`isStreaming`, `error`)

- **Decision**: Maintain distinct TypeScript types for in-memory UI state (`RuntimeChatMessage` with optional `isStreaming?: boolean` and `error?: string | null`) versus durable storage (`PersistedChatMessage` with `{ id, role, content, createdAt }` only). Pass all writes through an explicit projection helper `toPersistedThread(thread)` and parse all reads through strict Zod object schemas (which strip unknown properties by default).
- **Rationale**: Guarantees by construction—both at compile time and during runtime serialization—that `isStreaming`, `error`, or future ephemeral UI flags never reach `localStorage` (`AC3` / `TC-1.3a-03`) and restored conversations always open in a clean idle state.
- **Alternatives considered**:
  - _`JSON.stringify` key-blacklist replacer_: Brittle if new transient UI flags are added in later stories (`GL-65`, `GL-70`) without updating the blacklist.

## R3. 20-Thread Cap, Eviction Ordering, and Turn Persistence Lifecycle

- **Decision**:
  1. Sort persisted threads by `updatedAt` descending (most recent activity first) and enforce `.slice(0, 20)` (`MAX_STORED_THREADS = 20`) on every write so creating a 21st thread deterministically prunes the oldest (least-recently-updated) thread (`AC3` / `TC-1.3a-03`).
  2. Trigger persistence only when an assistant reply completes (`done`) or when the visitor manually clicks **Stop** after non-empty partial assistant text (`content.trim().length > 0`) has arrived (Clarification Q2). Failed or zero-reply turns remain ephemeral in the active session canvas and are never written to `localStorage`.
  3. Inject a lightweight `StorageAdapter` (`Pick<Storage, "getItem" | "setItem">`, matching `frontendv2/src/lib/theme.ts`) and wrap `getItem`/`setItem` in `try/catch` so private-browsing `SecurityError` or `QuotaExceededError` degrades gracefully to in-memory session state (`FR-006`).
- **Rationale**: Preserves actively resumed conversations over stale ones, prevents broken/unanswered turns from cluttering **Recent chats**, and enables fast zero-DOM unit tests under `node --import tsx --test`.
- **Alternatives considered**:
  - _Evicting by `createdAt`_: Would unexpectedly delete an older conversation that the visitor actively resumed and updated minutes earlier.
  - _Persisting immediately on user question submit_: Leaves orphan unanswered threads in **Recent chats** whenever a request fails or is aborted before the first token arrives.

## R4. Stateless 8-Message Outgoing Context Window (`buildOutgoingHistory`)

- **Decision**: Implement a pure selector `buildOutgoingHistory(messages, maxMessages = 8)` used whenever `POST /api/chat` is called. It filters prior thread messages to completed durable turns (`!isStreaming`, `!error`, `content.trim().length > 0`), selects at most the trailing `8` messages (`slice(-8)`) in chronological oldest-to-newest order (`AC4` / `TC-1.3a-04`), and bounds each outgoing turn's `content` to `1,000` characters (matching `GL-60`'s backend `ChatHistoryTurn` contract) without truncating the full message saved in `localStorage` or shown in the UI.
- **Rationale**: Guarantees `payload.history.length <= 8` (`TC-1.3a-04`) and prevents HTTP `422` validation errors from `POST /api/chat` when earlier assistant answers exceed `1,000` characters, while preserving 100% of the conversation transcript locally.
- **Alternatives considered**:
  - _Truncating messages before saving to `localStorage`_: Permanently clips long assistant answers when the visitor reloads and reviews a thread.

## R5. SSR Hydration Safety, Reload Landing State, Lens Sync, and Mobile Drawer Integration

- **Decision**:
  1. On initial render and full browser reload, `activeThreadId` initializes to `null` (fresh empty chat canvas showing `GL-62`'s 3 inline lens cards, per Clarification Q3), while saved threads hydrate client-side after mount into the **Recent chats** sidebar list (`FR-007`).
  2. Each `PersistedChatThread` stores `persona: PersonaId` (`"recruiter" | "developer" | "client"`, defaulting to `"recruiter"`). Clicking a thread in **Recent chats** restores its full `messages` into the canvas and restores `thread.persona` into the active session lens (Clarification Q1, `FR-008`).
  3. Extend `WorkspaceShellProps.sidebarContent` in `@/features/workspace-shell` backward-compatibly to accept either `React.ReactNode` or a render callback `(ctx: WorkspaceSidebarRenderContext) => React.ReactNode` providing `{ isCollapsed, closeMobileDrawer }`. Selecting a thread in `RecentChatsList` invokes `closeMobileDrawer()` so mobile visitors immediately see their restored conversation (`FR-008`).
- **Rationale**: Prevents Next.js 16 / React 19 server-vs-client hydration mismatches, maintains strict feature boundary isolation (`frontendv2/AGENTS.md` §3.2) without introducing global React Context providers, keeps all `GL-61` shell tests backward-compatible, and prepares clean seams for `GL-70` (`1.3b FE` lifecycle controls).
- **Alternatives considered**:
  - _Reading `window.localStorage` synchronously during initial render_: Causes React hydration mismatch warnings because the server renders an empty list.
  - _Automatically reopening the latest thread on reload_: Conflicts with Clarification Q3, `TC-1.3a-01`, `GL-62` Q2, and blocks returning visitors from starting a fresh chat prior to `GL-70`'s **New Chat** button.
