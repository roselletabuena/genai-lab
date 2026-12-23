---
description: "Task list for feature implementation: Automatic Browser Persistence & Recent Chats Restoration"
---

# Tasks: Automatic Browser Persistence & Recent Chats Restoration

**Input**: Design documents from `/specs/007-persist-recent-chats/`

**Prerequisites**: [plan.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/plan.md), [spec.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/spec.md), [research.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/research.md), [data-model.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/data-model.md), [contracts/chat-store.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/contracts/chat-store.md), [quickstart.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/quickstart.md)

**Tests**: Required per Constitution Principle I (**TDD at Public Seams — NON-NEGOTIABLE**). Write failing unit/Playwright tests against public exports, DOM test IDs, and `POST /api/chat` network boundaries before implementing each seam.

**Organization**: Tasks are grouped by user story (`US1`–`US4`) in priority order so each story can be implemented, tested, and demonstrated independently while tracing directly to Jira `GL-63` test cases `TC-1.3a-01` through `TC-1.3a-04` and Clarifications Q1–Q3.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (`[US1]`, `[US2]`, `[US3]`, `[US4]`) — included only in User Story phases
- Exact repository file paths are included in every task description

## Path Conventions

- Standalone frontend package: `frontendv2/` (use `--no-workspaces` for package installs per `frontendv2/AGENTS.md`)
- Feature slices: `frontendv2/src/features/portfolio-chat/` and `frontendv2/src/features/workspace-shell/`
- Automated tests: `frontendv2/tests/unit/` and `frontendv2/tests/e2e/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the isolated worktree, install the `zod` schema validation dependency, and verify baseline directories.

- [x] T001 Create isolated git worktree `.worktrees/feat-GL-63-persist-recent-chats` branched off `origin/main` as `feat/GL-63-persist-recent-chats` (Constitution Principle II) and ensure target directories `frontendv2/src/features/portfolio-chat/hooks/`, `frontendv2/src/features/portfolio-chat/components/`, `frontendv2/tests/unit/`, and `frontendv2/tests/e2e/` exist
- [x] T002 Install `zod@^4.3.6` using `npm install --no-workspaces zod@^4.3.6` in `frontendv2/package.json` and `frontendv2/package-lock.json` and verify `npm run typecheck` passes in `frontendv2/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Define canonical `ChatStore` constants, TypeScript types, Zod boundary schemas, title derivation, injectable `StorageAdapter` seam, and the backward-compatible `WorkspaceShell` sidebar render context required by all user stories.

**⚠️ CRITICAL**: No user story work begins until this foundational phase compiles and passes its tests.

- [x] T003 [P] Write failing foundational unit tests for `CHAT_STORE_STORAGE_KEY` (`"roselle-chat-store"`), `CHAT_STORE_VERSION` (`1`), `deriveThreadTitle` (`MAX_THREAD_TITLE_CHARS = 50`, whitespace collapsing, `49` characters + `"…"` truncation, `"New conversation"` empty fallback), and baseline Zod schema acceptance (`PersistedChatMessageSchema`, `PersistedChatThreadSchema`, `ChatStoreEnvelopeSchema`) in `frontendv2/tests/unit/chat-store.test.ts`
- [x] T004 [P] Add failing Playwright/component regression test verifying `WorkspaceShell` `sidebarContent` supports both plain `React.ReactNode` and a `(ctx: WorkspaceSidebarRenderContext) => React.ReactNode` callback exposing `{ isCollapsed, closeMobileDrawer }` in `frontendv2/tests/e2e/workspace-shell.spec.ts`
- [x] T005 Implement constants (`CHAT_STORE_STORAGE_KEY = "roselle-chat-store"`, `CHAT_STORE_VERSION = 1`, `MAX_STORED_THREADS = 20`, `MAX_HISTORY_MESSAGES = 8`, `MAX_HISTORY_TURN_CHARS = 1000`, `MAX_THREAD_TITLE_CHARS = 50`), types (`PersonaId`, `ChatRole`, `PersistedChatMessage`, `RuntimeChatMessage`, `PersistedChatThread`, `ChatStoreEnvelope`, `OutgoingHistoryTurn`), Zod schemas enforcing exact `data-model.md` constraints (`PersistedChatMessage`: `id` `"Non-empty (min(1))"`, `role` `"\"user\" | \"assistant\""`, `content` `"Trimmed non-empty (trim().min(1))"`, `createdAt` `"Finite positive integer (int().nonnegative())"`; `PersistedChatThread`: `id` `"Non-empty (min(1))"`, `title` `"Trimmed non-empty (1..60 chars)"`, `persona` `"\"recruiter\" | \"developer\" | \"client\" (defaults to \"recruiter\" if omitted)"`, `createdAt` `"Finite non-negative integer"`, `updatedAt` `"Finite non-negative integer (>= createdAt)"`, `messages` `"min(1) durable messages"`; `ChatStoreEnvelope`: `version` `"z.literal(CHAT_STORE_VERSION)"`, `threads` `"Sorted by updatedAt desc, clamped to <= 20 on load/save"`), `deriveThreadTitle`, and injectable `StorageAdapter` helpers (`readChatStore` / `writeChatStore`) in `frontendv2/src/features/portfolio-chat/chat-store.ts`
- [x] T006 [P] Extend `WorkspaceShellProps.sidebarContent` and `SidebarProps.sidebarContent` backward-compatibly to accept `React.ReactNode | ((context: WorkspaceSidebarRenderContext) => React.ReactNode)` and re-export `WorkspaceSidebarRenderContext` in `frontendv2/src/features/workspace-shell/components/workspace-shell.tsx`, `frontendv2/src/features/workspace-shell/components/sidebar.tsx`, and `frontendv2/src/features/workspace-shell/index.ts`

**Checkpoint**: Schemas, storage adapter seam, title derivation, and `WorkspaceShell` render context are green — user story phases can now proceed.

---

## Phase 3: User Story 1 - Automatic Saving & One-Click Restoration of Recent Conversations (Priority: P1) 🎯 MVP

**Goal**: Automatically persist conversations to browser `localStorage` once an assistant reply finishes or is manually stopped with non-empty partial reply text (omitting failed/zero-reply turns per Clarification Q2), open on a fresh empty chat canvas on reload while listing saved threads under **Recent chats** ordered by `updatedAt` descending (Clarification Q3), and restore full messages plus the thread's saved `persona` lens on click (Clarification Q1) while closing the mobile drawer (`TC-1.3a-01`).

**Independent Test**: Complete 1 chat turn, reload the browser, verify the main canvas opens on a fresh empty chat while the saved thread appears under **Recent chats**, click the thread, and confirm all prior messages and its exploration lens restore cleanly (`TC-1.3a-01`).

### Tests for User Story 1 ⚠️

> **NOTE: Write these tests FIRST and verify they FAIL before implementing**

- [x] T007 [P] [US1] Add failing unit tests verifying `upsertStoredThread` creates a new thread on completed reply or stopped non-empty partial reply, skips failed/zero-reply turns (Clarification Q2), updates existing threads in place and promotes `updatedAt` ordering on follow-up turns, and persists/restores `persona` (`"recruiter" | "developer" | "client"`, defaulting to `"recruiter"` per Clarification Q1) in `frontendv2/tests/unit/chat-store.test.ts`
- [x] T008 [P] [US1] Create failing Playwright E2E tests covering `TC-1.3a-01` (complete 1 chat turn → reload page → fresh empty chat canvas shown per Clarification Q3 while thread is listed under **Recent chats** → click thread restores full messages and saved `persona` lens per Clarification Q1), follow-up turn updating the restored thread in place without duplication, and mobile viewport (`390×844`) thread click closing the slide-out drawer (`FR-008`) in `frontendv2/tests/e2e/recent-chats.spec.ts`

### Implementation for User Story 1

- [x] T009 [US1] Implement `upsertStoredThread` and turn-persistence eligibility checks (requiring at least 1 durable assistant message or manually stopped partial reply with `content.trim().length > 0`, rejecting failed/zero-reply turns per `FR-002` and Clarification Q2, and sorting `threads` by `updatedAt` descending) in `frontendv2/src/features/portfolio-chat/chat-store.ts`
- [x] T010 [P] [US1] Create Client Component `RecentChatsList` implementing the `contracts/chat-store.md` DOM & accessibility contract (`<section aria-labelledby="recent-chats-heading" data-testid="recent-chats-section">`, `<h2 id="recent-chats-heading">Recent chats</h2>`, `data-testid="recent-chats-empty"`, `<ul data-testid="recent-chats-list">`, and `<button type="button" data-testid="recent-chat-item-{thread.id}" aria-current={isActive ? "true" : undefined}>` with single-line `truncate`, `Tab`/`Enter`/`Space` keyboard activation, and Light/Dark `:focus-visible` rings per `FR-007` & `FR-012`) in `frontendv2/src/features/portfolio-chat/components/recent-chats-list.tsx`
- [x] T011 [US1] Implement `useChatStore` client hook initializing `activeThreadId` to `null` on page load/reload (Clarification Q3), hydrating `threads` post-mount via `useEffect` (`readChatStore()`) to prevent SSR hydration mismatches, exposing `saveCompletedTurn` (storing `persona: activeLens`), and exposing `selectThread` (returning `{ thread, messages, persona }`) in `frontendv2/src/features/portfolio-chat/hooks/use-chat-store.ts`
- [x] T012 [US1] Wire `useChatStore` and `RecentChatsList` into the portfolio chat workspace and `WorkspaceShell` `sidebarContent` render callback (restoring `thread.messages` and `thread.persona` on click, invoking `closeMobileDrawer()` on mobile selection, and exporting public symbols while excluding out-of-scope `GL-70` `New Chat`/`Cmd+K`/delete/clear controls per `FR-013`) in `frontendv2/src/features/portfolio-chat/components/portfolio-chat-workspace.tsx`, `frontendv2/src/features/portfolio-chat/index.ts`, and `frontendv2/src/app/page.tsx`

**Checkpoint**: User Story 1 (`TC-1.3a-01`, Clarifications Q1–Q3) is independently functional and testable end-to-end.

---

## Phase 4: User Story 2 - Bounded Storage Cap & Clean Saved Conversation State (Priority: P1)

**Goal**: Cap persisted conversations at `20` threads by pruning the oldest thread (`updatedAt` minimum) when a 21st thread is saved, and strip all transient runtime properties (`isStreaming?: boolean` `"No (stripped)"`, `error?: string | null` `"No (stripped)"`, and unknown keys) before persisting (`TC-1.3a-03`).

**Independent Test**: Seed 20 threads with transient `isStreaming` and `error` fields on runtime messages, save a 21st thread, and verify stored thread count stays `20`, the least-recently-updated thread is pruned, and serialized `localStorage` JSON contains zero `isStreaming` or `error` fields (`TC-1.3a-03`).

### Tests for User Story 2 ⚠️

- [x] T013 [P] [US2] Add failing unit tests for `TC-1.3a-03` verifying 21st thread insertion prunes the oldest thread by `updatedAt` keeping `threads.length === 20`, defensive load clamping trims manually oversized (>20) stored arrays to `20`, and `toPersistedMessage` / `toPersistedThread` strip `isStreaming`, `error`, and extraneous runtime fields from serialized JSON in `frontendv2/tests/unit/chat-store.test.ts`

### Implementation for User Story 2

- [x] T014 [US2] Implement `toPersistedMessage` and `toPersistedThread` explicit durable field projections (omitting `isStreaming`, `error`, unknown runtime keys, and empty/error-only message placeholders per `FR-010`) and enforce `MAX_STORED_THREADS = 20` `updatedAt`-descending eviction in both `upsertStoredThread` and `readChatStore` (`FR-009`) in `frontendv2/src/features/portfolio-chat/chat-store.ts`

**Checkpoint**: User Story 2 (`TC-1.3a-03`) passes unit verification with 20-thread eviction and zero transient leakage.

---

## Phase 5: User Story 3 - Bounded Recent Context Sent on Follow-Up Questions (Priority: P1)

**Goal**: Ensure `POST /api/chat` receives at most the `8` most recent prior completed durable messages (`MAX_HISTORY_MESSAGES = 8`, ordered oldest-to-newest, each `OutgoingHistoryTurn` having `role` `"\"user\" | \"assistant\""` and `content` `"Trimmed non-empty, <= 1000 chars"`) while preserving the full 12+ message conversation locally (`TC-1.3a-04`).

**Independent Test**: Restore or build an active thread with 12 completed messages, submit a 13th question, and verify `POST /api/chat` receives `history.length === 8` (messages 5–12) while all 13+ messages remain visible in the canvas (`TC-1.3a-04`).

### Tests for User Story 3 ⚠️

- [x] T015 [P] [US3] Add failing unit tests for `TC-1.3a-04` (`buildOutgoingHistory` on 12 messages returns `8` items `5..12` in chronological order, `<8` messages returns all durable turns, excludes `isStreaming`/`error`/empty turns, and truncates per-turn `content` to `MAX_HISTORY_TURN_CHARS = 1000` without mutating source messages) in `frontendv2/tests/unit/chat-store.test.ts` and failing Playwright network-payload assertion for a 13th message in `frontendv2/tests/e2e/recent-chats.spec.ts`

### Implementation for User Story 3

- [x] T016 [US3] Implement pure `buildOutgoingHistory(messages, maxMessages = MAX_HISTORY_MESSAGES)` in `frontendv2/src/features/portfolio-chat/chat-store.ts` and wire `POST /api/chat` request payload construction in `frontendv2/src/features/portfolio-chat/components/portfolio-chat-workspace.tsx` to send `buildOutgoingHistory(priorMessages)` as `history` while keeping the full saved message list in UI and `localStorage` (`FR-011`)

**Checkpoint**: User Story 3 (`TC-1.3a-04`) passes both unit and E2E network payload verification.

---

## Phase 6: User Story 4 - Resilient Recovery from Corrupted or Outdated Browser Data (Priority: P2)

**Goal**: Self-heal in `<1s` to `{ version: 1, threads: [] }` with zero uncaught runtime or console errors whenever `localStorage` contains malformed JSON (`"{bad"`), an unsupported schema version (`{"version": 99}`), invalid nested entities, or blocked/quota-exceeded storage (`TC-1.3a-02`).

**Independent Test**: Seed `localStorage` key `"roselle-chat-store"` with `"{bad"` and separately with `'{"version": 99}'`, load the app, and confirm 0 threads render (`recent-chats-empty`), zero uncaught errors occur, and subsequent turns overwrite storage cleanly (`TC-1.3a-02`).

### Tests for User Story 4 ⚠️

- [x] T017 [P] [US4] Add failing negative unit tests for `TC-1.3a-02` (malformed JSON `"{bad"`, unsupported version `'{"version":99}'`, structurally invalid thread/message objects, and `StorageAdapter` mocks throwing `SecurityError` on `getItem` or `QuotaExceededError` on `setItem`) in `frontendv2/tests/unit/chat-store.test.ts` and failing Playwright corrupted-storage startup test asserting zero `pageerror` / console errors and clean overwrite on next completed turn in `frontendv2/tests/e2e/recent-chats.spec.ts`

### Implementation for User Story 4

- [x] T018 [US4] Harden `readChatStore` and `writeChatStore` error boundaries (`JSON.parse` + `ChatStoreEnvelopeSchema.safeParse` fallback to `{ version: 1, threads: [] }` and `try/catch` storage guards for `FR-004`, `FR-005`, `FR-006`) in `frontendv2/src/features/portfolio-chat/chat-store.ts` and ensure graceful in-memory fallback in `frontendv2/src/features/portfolio-chat/hooks/use-chat-store.ts`

**Checkpoint**: All 4 user stories (`TC-1.3a-01` through `TC-1.3a-04`) are independently functional and passing.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final responsive/accessibility polish, out-of-scope boundary audit, and full quickstart quality gate verification.

- [x] T019 [P] Verify desktop collapsed icon-rail (`60px`) hides `RecentChatsList` cleanly with zero horizontal overflow and confirm Graphite Monochrome Light/Dark `:focus-visible` rings across `frontendv2/src/features/portfolio-chat/components/recent-chats-list.tsx` and `frontendv2/tests/e2e/recent-chats.spec.ts`
- [x] T020 [P] Audit public exports, strict TypeScript types (zero `any`), leaf `"use client"` directives, and `FR-013` story boundary (zero `GL-70` `New Chat`/`Cmd+K`, single-thread delete, or `Clear history` controls) across `frontendv2/src/features/portfolio-chat/index.ts` and `frontendv2/src/features/portfolio-chat/components/recent-chats-list.tsx`
- [x] T021 Run complete validation suite (`npm run typecheck`, `npm test`, `npm run test:e2e`, and `npm run build` in `frontendv2/`, plus `npx prettier --check` on touched files) per `specs/007-persist-recent-chats/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1: Setup (`T001`–`T002`)**: No dependencies — starts immediately (note upstream story dependency on `GL-69` chat composer/SSE turn flow in `frontendv2/src/features/portfolio-chat/`).
- **Phase 2: Foundational (`T003`–`T006`)**: Depends on Phase 1 (`zod@^4.3.6` installed) — **BLOCKS** all user story phases.
- **Phase 3: User Story 1 (`T007`–`T012`, P1 🎯 MVP)**: Depends on Phase 2 (`T005`, `T006`).
- **Phase 4: User Story 2 (`T013`–`T014`, P1)**: Pure `chat-store.ts` tasks can start right after Phase 2 (`T005`) in parallel with `US1` UI work (`T010`), or sequentially after `T009`.
- **Phase 5: User Story 3 (`T015`–`T016`, P1)**: Pure `buildOutgoingHistory` (`chat-store.ts`) depends only on Phase 2 (`T005`); request-wiring in `portfolio-chat-workspace.tsx` integrates cleanly alongside or after `T012`.
- **Phase 6: User Story 4 (`T017`–`T018`, P2)**: Depends on Phase 2 (`T005`) and validates recovery end-to-end once `RecentChatsList` (`T010`–`T012`) is wired.
- **Phase 7: Polish (`T019`–`T021`)**: Depends on Phases 3–6 completing.

### Within Each User Story (TDD Loop)

1. Write failing unit and/or Playwright test tasks first (`T007`/`T008`, `T013`, `T015`, `T017`).
2. Implement pure `chat-store.ts` transformations and verify `npm test` turns green.
3. Implement leaf UI / hook wiring (`recent-chats-list.tsx`, `use-chat-store.ts`, `portfolio-chat-workspace.tsx`) and verify `npm run test:e2e` turns green.

### Parallel Opportunities

- **Phase 2**: `T003` and `T004` run in parallel; `T005` (`chat-store.ts`) and `T006` (`workspace-shell/`) touch completely separate feature directories and run in parallel.
- **Phase 3 (`US1`)**: `T007` (unit tests) and `T008` (Playwright tests) run in parallel; `T009` (`chat-store.ts`) and `T010` (`recent-chats-list.tsx`) run in parallel before `T011`–`T012`.
- **Cross-Story Parallelism**: While one developer builds `RecentChatsList` + workspace wiring (`T010`–`T012` in `US1`), another can implement `buildOutgoingHistory` (`T015`–`T016` in `US3`) and corruption-recovery unit tests (`T017` in `US4`).
- **Phase 7**: `T019` and `T020` run in parallel before final gate `T021`.

---

## Parallel Example: User Story 1 (MVP)

```bash
# 1. Launch failing unit + E2E tests for User Story 1 in parallel:
Task T007: "Add failing unit tests for upsertStoredThread, Q1 persona round-trip, and Q2 turn eligibility in frontendv2/tests/unit/chat-store.test.ts"
Task T008: "Create failing Playwright E2E tests covering TC-1.3a-01, Q3 fresh reload canvas, and mobile drawer close in frontendv2/tests/e2e/recent-chats.spec.ts"

# 2. Build store persistence and sidebar list UI in parallel across separate files:
Task T009: "Implement upsertStoredThread and turn-persistence eligibility checks in frontendv2/src/features/portfolio-chat/chat-store.ts"
Task T010: "Create Client Component RecentChatsList in frontendv2/src/features/portfolio-chat/components/recent-chats-list.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete **Phase 1: Setup** (`T001`–`T002`) and **Phase 2: Foundational** (`T003`–`T006`).
2. Complete **Phase 3: User Story 1** (`T007`–`T012`).
3. **STOP and VALIDATE**: Run `TC-1.3a-01` — complete a chat turn, reload the browser, verify empty-canvas landing + **Recent chats** listing, and click to restore full messages and exploration lens.

### Incremental Delivery

1. **Setup + Foundational** → Versioned Zod schema & `WorkspaceShell` render context ready.
2. **Add US1 (`TC-1.3a-01`)** → Automatic save & one-click sidebar restore working end-to-end (MVP).
3. **Add US2 (`TC-1.3a-03`)** → 20-thread eviction & transient field stripping enforced.
4. **Add US3 (`TC-1.3a-04`)** → Outgoing `POST /api/chat` context bounded to trailing 8 messages (`<= 1,000` chars/turn).
5. **Add US4 (`TC-1.3a-02`) + Polish** → Self-healing storage recovery & full responsive/keyboard audit complete, ready to unblock `GL-70` (`1.3b FE`).
