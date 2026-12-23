# Implementation Plan: Automatic Browser Persistence & Recent Chats Restoration

**Branch**: `007-persist-recent-chats` | **Date**: 2026-12-24 | **Spec**: [spec.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/spec.md)

**Input**: Feature specification from `/specs/007-persist-recent-chats/spec.md` (Jira: [GL-63](https://the-three-devsketeers.atlassian.net/browse/GL-63), Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59), Blocked by: [GL-69](https://the-three-devsketeers.atlassian.net/browse/GL-69), Blocks: [GL-70](https://the-three-devsketeers.atlassian.net/browse/GL-70))

## Summary

Implement a versioned, Zod-validated browser `ChatStore` (`"roselle-chat-store"`, `version: 1`) and sidebar **Recent chats** restoration list inside `frontendv2/src/features/portfolio-chat/`. Whenever an assistant reply completes—or is manually stopped after producing partial reply text—the active conversation thread (including its auto-generated title and last-used `persona` exploration lens) is stripped of transient runtime fields (`isStreaming`, `error`), persisted to `localStorage`, ordered by `updatedAt` descending, and capped at `20` threads by pruning the oldest thread. On reload, malformed JSON or unsupported storage versions self-heal cleanly to an empty thread list with zero uncaught errors; the main canvas opens on a fresh empty chat while **Recent chats** lists saved threads for one-click message and lens restoration. When sending follow-up messages, `buildOutgoingHistory` restricts `POST /api/chat` `history` to at most the trailing `8` completed messages (`<= 1,000` characters per turn) while preserving the full transcript locally.

## Technical Context

**Language/Version**: TypeScript 7.1+ (strict mode) on Node.js 20+

**Primary Dependencies**: Next.js 16.5 (App Router, Turbopack), React 19.3, Tailwind CSS v4, `lucide-react`, and `zod@^4.3.6` (installed in `frontendv2/` via `npm install --no-workspaces zod@^4.3.6`, matching `backend/` and `frontend/`)

**Storage**: Browser `window.localStorage` under key `"roselle-chat-store"` (`version: 1` JSON envelope, max `20` threads, graceful in-memory fallback when storage is unavailable or quota-restricted)

**Testing**: Node native test runner (`node --import tsx --test tests/unit/*.test.ts`) for pure `ChatStore` schemas, corruption recovery, 20-thread eviction, transient stripping, and 8-message history window (`TC-1.3a-02`, `TC-1.3a-03`, `TC-1.3a-04`) + Playwright E2E/integration tests (`tests/e2e/recent-chats.spec.ts`) covering reload & click restoration (`TC-1.3a-01`), mobile drawer auto-close, and outgoing `POST /api/chat` history payloads

**Target Platform**: Modern desktop (`≥768px`, expanded `264px` sidebar & collapsed `60px` icon rail) and mobile (`<768px`, slide-out drawer) browsers

**Project Type**: Standalone greenfield Next.js web frontend (`frontendv2/`)

**Performance Goals**: `<5ms` synchronous storage parse/validation for 20 threads (`<1s` total startup recovery on corrupted payloads per `SC-002`); zero SSR/client hydration mismatches; zero layout shift when populating **Recent chats**

**Constraints**: Maximum `20` stored threads; zero persisted `isStreaming` or `error` fields; maximum `8` prior messages (`<= 1,000` chars per turn per `GL-60`) sent in `POST /api/chat` `history`; explicit out-of-scope boundary excluding `New Chat` / `Cmd+K`, single-thread delete, and `Clear history` UI controls (`GL-70` / `1.3b FE`)

**Scale/Scope**: 1 vertical feature slice extension (`frontendv2/src/features/portfolio-chat/`) + 1 backward-compatible render-context prop union on `WorkspaceShell` (`frontendv2/src/features/workspace-shell/`), ~4 focused modules + unit and Playwright test suites

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                               | Status              | Verification / Notes                                                                                                                                                                                                                                                                                           |
| :------------------------------------------------------ | :------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I. TDD at Public Seams**                              | PASS                | Unit tests target exported `ChatStore` public functions (`readChatStore`, `upsertStoredThread`, `buildOutgoingHistory`, `deriveThreadTitle`) with injected `StorageAdapter` seams; Playwright tests target user-visible DOM and `POST /api/chat` network boundary (`TC-1.3a-01`–`TC-1.3a-04`).                 |
| **II. Isolated Worktrees & Zero Main Contamination**    | PASS                | Implementation must execute inside an isolated git worktree branched off `origin/main` named `feat/GL-63-persist-recent-chats`.                                                                                                                                                                                |
| **III. Strict Schema Validation & Contract Boundaries** | PASS                | Every `localStorage` load passes through Zod schemas (`ChatStoreEnvelopeSchema`, `PersistedChatThreadSchema`, `PersistedChatMessageSchema`); invalid JSON or unsupported `version` fails safely to an empty store; outgoing `history` respects `GL-60`'s `<= 8` items and `<= 1,000` chars bounds; zero `any`. |
| **IV. Atomic Commits & Jira Traceability**              | PASS                | Conventional commits tagged with `[GL-63]` separating dependency setup, pure `ChatStore` + unit tests, `RecentChatsList` + shell integration, and Playwright E2E tests.                                                                                                                                        |
| **V. Cloud-Native & LocalStack Parity**                 | N/A (Browser-local) | Pure browser `localStorage` persistence + stateless `POST /api/chat` client payload slicing; no AWS infrastructure changes.                                                                                                                                                                                    |
| **`frontendv2` Architecture Rules**                     | PASS                | Thin `src/app/`; domain persistence & hooks isolated inside `src/features/portfolio-chat/`; `WorkspaceShell` updated strictly via its public `sidebarContent` prop contract in `src/features/workspace-shell/index.ts`; `"use client"` pushed down to interactive leaf components.                             |

_Post-Design Re-check_: All 6 gates remain **PASS** after Phase 0 research and Phase 1 data-model/contract design. Zero violations requiring Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/007-persist-recent-chats/
├── plan.md                      # This implementation plan
├── research.md                  # Phase 0 architectural & storage decisions
├── data-model.md                # Versioned envelope, Zod schemas & state transitions
├── quickstart.md                # Validation commands & Jira TC matrix
├── contracts/
│   └── chat-store.md            # Public exports, localStorage JSON, props, DOM/a11y & history window
├── checklists/
│   └── requirements.md          # Spec quality validation checklist (16/16 pass)
└── tasks.md                     # Phase 2 task list (generated by /speckit-tasks)
```

### Source Code (`frontendv2/`)

```text
frontendv2/
├── package.json                                            # Add zod@^4.3.6 (--no-workspaces)
├── src/
│   └── features/
│       ├── workspace-shell/
│       │   ├── index.ts                                    # Re-export WorkspaceSidebarRenderContext
│       │   └── components/
│       │       ├── workspace-shell.tsx                     # Support sidebarContent render callback ({ isCollapsed, closeMobileDrawer })
│       │       └── sidebar.tsx                             # Pass render context to desktop & mobile nav slots
│       └── portfolio-chat/
│           ├── index.ts                                    # Public barrel exports (chat-store, useChatStore, RecentChatsList)
│           ├── chat-store.ts                               # Zod schemas, read/write/upsert, 20-thread eviction, transient stripping, buildOutgoingHistory
│           ├── hooks/
│           │   └── use-chat-store.ts                       # Client hydration hook, activeThreadId (null on reload), turn persistence & thread restore
│           └── components/
│               └── recent-chats-list.tsx                   # Client: "Recent chats" sidebar list, active indicator, empty state & keyboard focus
└── tests/
    ├── unit/
    │   └── chat-store.test.ts                              # Unit tests: TC-1.3a-02, TC-1.3a-03, TC-1.3a-04, Clarifications Q1–Q2
    └── e2e/
        └── recent-chats.spec.ts                            # Playwright E2E tests: TC-1.3a-01, reload fresh canvas (Q3), lens restore (Q1), mobile drawer close
```

**Structure Decision**: Extends the `frontendv2/src/features/portfolio-chat/` vertical slice established in `frontendv2/AGENTS.md` (and shared with `GL-69` and `GL-62`), keeping pure storage/schema logic in `chat-store.ts` (testable directly in Node via `StorageAdapter` injection, mirroring `src/lib/theme.ts`) and connecting to `WorkspaceShell` exclusively through its public `sidebarContent` prop boundary.

## Complexity Tracking

No Constitution violations — zero unnecessary abstractions, global contexts, or unapproved packages introduced.
