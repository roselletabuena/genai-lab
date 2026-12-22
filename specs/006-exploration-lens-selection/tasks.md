---
description: "Task list for feature implementation: Inline Exploration Lens Selection & Switching"
---

# Tasks: Inline Exploration Lens Selection & Switching

**Input**: Design documents from `/specs/006-exploration-lens-selection/`

**Prerequisites**: [plan.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/plan.md), [spec.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/spec.md), [research.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/research.md), [data-model.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/data-model.md), [contracts/lens-selection.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/contracts/lens-selection.md), [quickstart.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/quickstart.md)

**Tests**: Required per Constitution Principle I (**TDD at Public Seams — NON-NEGOTIABLE**). Write failing tests before implementing each unit or user story seam.

**Organization**: Tasks are grouped by user story (`US1`–`US4`) in priority order so each increment is independently testable and verifiable against Jira test cases `TC-1.2FE-01` through `TC-1.2FE-05` and Clarifications Q1–Q3.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (`US1`, `US2`, `US3`, `US4`) — omitted for Setup, Foundational, and Polish phases
- Exact file paths included in every task description

## Path Conventions

- All implementation and test files live under standalone `frontendv2/` (use `--no-workspaces` if installing any package).
- Feature slice: `frontendv2/src/features/portfolio-chat/`
- Tests: `frontendv2/tests/unit/` and `frontendv2/tests/e2e/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare the isolated worktree and confirm prerequisite shell/chat boundaries before writing code.

- [ ] T001 Create isolated git worktree branched off `origin/main` named `feat/GL-62-exploration-lens-selection` (Constitution Principle II)
- [ ] T002 Verify `WorkspaceShell` (`sidebarContent`, `children`) from `GL-61` and chat submit callback seam from `GL-69` are available in `frontendv2/src/features/` and confirm target folders `frontendv2/src/features/portfolio-chat/components/`, `frontendv2/tests/unit/`, and `frontendv2/tests/e2e/` exist

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Define the canonical lens types, curated copy, strict validation guard, and pure session-only state transitions required by all user stories.

**⚠️ CRITICAL**: No user story component work begins until this phase passes its unit tests.

- [ ] T003 [P] Write failing unit tests for lens config invariants, `parsePersonaId`, `createInitialLensState`, `selectLensInline`, `selectLensFromSidebar`, and `resetCanvasToLensCards` (including `TC-1.2FE-05`, Q1, Q2, Q3) in `frontendv2/tests/unit/lens-state.test.ts`
- [ ] T004 Implement canonical `PersonaId` (`"recruiter" | "developer" | "client"`), `DEFAULT_PERSONA = "recruiter"`, `SuggestedPrompt` (`prompt.trim().length > 0` and `prompt.length <= 1000`), `ExplorationLens`, and `LENS_CONFIG` (exactly 3 lenses in order `recruiter`, `developer`, `client`; `canvasLabel` / `sidebarLabel` mapping `Founder / Client` ↔ `Client`; exactly 4 curated prompts per lens, 12 total) in `frontendv2/src/features/portfolio-chat/lens-config.ts`
- [ ] T005 Implement `CanvasStep` (`"selecting-lens" | "viewing-prompts"`), `LensState`, `createInitialLensState()` (session-only, no `localStorage`, defaulting to `{ activeLens: "recruiter", canvasStep: "selecting-lens" }`), `selectLensInline`, `selectLensFromSidebar` (transitions to `"viewing-prompts"` per Q1), `resetCanvasToLensCards`, and `parsePersonaId` (strictly returning `"recruiter"` for invalid inputs) in `frontendv2/src/features/portfolio-chat/lens-state.ts` (verify T003 passes via `node --test tests/unit/lens-state.test.ts`)

**Checkpoint**: Canonical config, validation boundaries, and pure state transitions are green — user story work can begin.

---

## Phase 3: User Story 1 - Non-Blocking Inline Lens Selection in Empty Chat (Priority: P1) 🎯 MVP

**Goal**: Show 3 inline exploration lens cards (`Recruiter`, `Developer`, `Founder / Client`) inside the empty chat canvas with zero blocking modal or welcome gate, keeping the sidebar and message composer immediately usable.

**Independent Test**: Load a fresh empty chat session (`TC-1.2FE-01`) and verify `lens-cards-grid` renders exactly 3 cards while the sidebar and composer accept input immediately.

### Tests for User Story 1 ⚠️

> **NOTE: Write this test FIRST and verify it FAILS before implementing the component**

- [ ] T006 [P] [US1] Add failing Playwright E2E test `TC-1.2FE-01` verifying fresh empty chat renders 3 inline lens cards (`Recruiter`, `Developer`, `Founder / Client`) with `data-testid="lens-cards-grid"` and `data-testid="lens-card-{id}"`, zero blocking overlay, and an immediately usable composer in `frontendv2/tests/e2e/lens-selection.spec.ts`

### Implementation for User Story 1

- [ ] T007 [US1] Create Client Component `LensSelectionCanvas` rendering the initial `selecting-lens` step (`data-testid="lens-cards-grid"` with 3 `button` cards displaying `canvasLabel` and concise `description`, Graphite Monochrome styling, and high-contrast `:focus-visible` rings in Light/Dark modes) in `frontendv2/src/features/portfolio-chat/components/lens-selection-canvas.tsx`
- [ ] T008 [US1] Wire `LensSelectionCanvas` into the empty-chat slot (`messages.length === 0`) alongside the always-enabled composer without any modal or welcome gate, keeping `"use client"` scoped to the interactive leaf component in `frontendv2/src/features/portfolio-chat/components/portfolio-chat-workspace.tsx` (verify `TC-1.2FE-01` passes)

**Checkpoint**: User Story 1 is independently functional and verifiable (`TC-1.2FE-01` green).

---

## Phase 4: User Story 2 - In-Place Step-Through to Tailored Suggested Prompts & Return (Priority: P1)

**Goal**: Clicking any inline lens card transitions the empty chat canvas in-place to that lens's 4 suggested prompts and a `"Change lens"` button; clicking `"Change lens"` returns cleanly to the 3 inline lens cards.

**Independent Test**: Click `Founder / Client` (`TC-1.2FE-02`) to verify 4 Founder/Client prompts and `Change lens` render in-place; click `Change lens` (`TC-1.2FE-05`) to verify the 3 inline cards reappear.

### Tests for User Story 2 ⚠️

- [ ] T009 [P] [US2] Add failing Playwright integration test `TC-1.2FE-02` (click `Founder / Client` → 4 Founder/Client prompts + `Change lens` button render in-place with `data-testid="suggested-prompts-grid"` and `data-active-lens="client"`) and `TC-1.2FE-05` (click `Change lens` → returns cleanly to `lens-cards-grid`) in `frontendv2/tests/e2e/lens-selection.spec.ts`

### Implementation for User Story 2

- [ ] T010 [US2] Extend `LensSelectionCanvas` to render the `viewing-prompts` step (`data-testid="suggested-prompts-grid"`, `data-active-lens={activeLens}`, 4 prompt cards with `data-testid="prompt-card-{prompt.id}"`, and a `"Change lens"` button with `data-testid="change-lens-button"`) with instant in-place transitions and no layout shift in `frontendv2/src/features/portfolio-chat/components/lens-selection-canvas.tsx`
- [ ] T011 [US2] Connect `onSelectLens` (`selectLensInline`) and `onChangeLens` (`resetCanvasToLensCards`) in `frontendv2/src/features/portfolio-chat/components/portfolio-chat-workspace.tsx`
- [ ] T012 [US2] Verify keyboard navigation (`Tab`, `Enter`/`Space`) and visible `:focus-visible` rings across all 3 lens cards, 4 prompt cards, and `"Change lens"` button in both Light and Dark themes in `frontendv2/src/features/portfolio-chat/components/lens-selection-canvas.tsx`

**Checkpoint**: User Story 2 is independently functional (`TC-1.2FE-02` and `TC-1.2FE-05` green).

---

## Phase 5: User Story 3 - One-Click Suggested Prompt Submission (Priority: P1)

**Goal**: Clicking any suggested prompt card immediately submits its exact prompt text with the active `persona` to `POST /api/chat` (guarded against double-clicks); unguided composer sends default to `persona: "recruiter"` (Q3).

**Independent Test**: Select `Developer`, click the first prompt card (`TC-1.2FE-03`), and assert `POST /api/chat` receives `{ message: "<exact prompt text>", persona: "developer", history: [] }` exactly once even on rapid double-click.

### Tests for User Story 3 ⚠️

- [ ] T013 [P] [US3] Add failing Playwright integration test `TC-1.2FE-03` (click first `Developer` prompt → intercepts `POST /api/chat` asserting `persona: "developer"`, exact prompt text, `history: []`, and only 1 request on double-click) plus unguided composer submit test asserting `persona: "recruiter"` (Clarification Q3) in `frontendv2/tests/e2e/lens-selection.spec.ts`

### Implementation for User Story 3

- [ ] T014 [US3] Add synchronous `inFlightRef` double-submission guard and `disabled={isSubmitting}` state to prompt card click handlers before invoking `onSubmitPrompt(prompt.prompt, activeLens)` in `frontendv2/src/features/portfolio-chat/components/lens-selection-canvas.tsx`
- [ ] T015 [US3] Wire `onSubmitPrompt` and unguided composer submission in `frontendv2/src/features/portfolio-chat/components/portfolio-chat-workspace.tsx` to submit `{ message, persona: activeLens, history }` to `POST /api/chat` using `DEFAULT_PERSONA` (`"recruiter"`) when submitted before explicit selection

**Checkpoint**: User Story 3 is independently functional (`TC-1.2FE-03` and Q3 green).

---

## Phase 6: User Story 4 - Anytime Lens Switching from the Sidebar Without Losing History (Priority: P2)

**Goal**: Provide a persistent sidebar lens switcher (`Recruiter`, `Developer`, `Client`) usable across desktop expanded (`264px`), desktop collapsed rail (`60px`), and mobile drawer states. Switching keeps canvas and sidebar in sync (including Q1 empty-chat jump to 4 prompts), stays session-only across reloads (Q2), and preserves prior messages mid-conversation (`TC-1.2FE-04`).

**Independent Test**: Send 2 messages under `recruiter`, switch sidebar lens to `Developer`, send `"Show me code"` (`TC-1.2FE-04`), and verify prior 2 messages stay intact and the new request sends `persona: "developer"` with prior turns in `history`.

### Tests for User Story 4 ⚠️

- [ ] T016 [P] [US4] Add failing Playwright tests in `frontendv2/tests/e2e/lens-selection.spec.ts` covering `TC-1.2FE-04` (2 prior messages under `recruiter`, switch sidebar to `Developer`, send `"Show me code"` → prior 2 messages intact, new `POST /api/chat` sends `persona: "developer"`), Clarification Q1 (sidebar click on 3-card empty chat jumps to 4 prompts + `Change lens`), and Clarification Q2 (full reload resets to 3 inline lens cards)

### Implementation for User Story 4

- [ ] T017 [P] [US4] Create Client Component `LensSidebarSwitcher` (`role="radiogroup"`, `aria-label="Exploration lens"`, `data-testid="sidebar-lens-switcher"`, options `role="radio"`, `aria-checked={activeLens === id}`, `data-testid="sidebar-lens-{id}"`) displaying `sidebarLabel` (`Recruiter`, `Developer`, `Client`) when expanded/mobile and compact icon buttons with `aria-label` + `title` tooltips when desktop collapsed (`60px`) in `frontendv2/src/features/portfolio-chat/components/lens-sidebar-switcher.tsx`
- [ ] T018 [US4] Wire `LensSidebarSwitcher` into `WorkspaceShell`'s `sidebarContent` prop using `selectLensFromSidebar` so canvas and sidebar stay synchronized on empty chat (Q1), mid-conversation switches preserve existing `messages` verbatim (`TC-1.2FE-04`), and in-flight streams are unaffected in `frontendv2/src/features/portfolio-chat/components/portfolio-chat-workspace.tsx`
- [ ] T019 [US4] Export public lens types, config, state helpers, `LensSelectionCanvas`, and `LensSidebarSwitcher` from the feature barrel in `frontendv2/src/features/portfolio-chat/index.ts`

**Checkpoint**: All 4 user stories are independently functional and aligned with `contracts/lens-selection.md`.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verify full quality gates, responsive layouts, accessibility, and documentation freshness before PR submission.

- [ ] T020 Run `npm run typecheck` and `node --test tests/unit/lens-state.test.ts` inside `frontendv2/` and verify Prettier formatting against root `.prettierrc` (0 errors)
- [ ] T021 Run full Playwright suite `npx playwright test tests/e2e/lens-selection.spec.ts` covering `TC-1.2FE-01`–`TC-1.2FE-05`, Q1–Q3, keyboard navigation, and desktop expanded (`1280×800`), desktop collapsed (`60px`), and mobile (`390×844`) zero-overflow checks per [quickstart.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/quickstart.md)
- [ ] T022 Run `npm run graph:generate` from repository root to refresh the Graphify AST knowledge graph after adding new feature slice files (graceful warning allowed if prerequisites absent)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 — BLOCKS all user stories (`US1`–`US4`).
- **Phase 3 (`US1`, P1)**: Depends on Phase 2 — MVP inline 3-card empty canvas.
- **Phase 4 (`US2`, P1)**: Depends on Phase 3 (`LensSelectionCanvas` base).
- **Phase 5 (`US3`, P1)**: Depends on Phase 4 (prompt cards visible to click & submit).
- **Phase 6 (`US4`, P2)**: Depends on Phase 2 (pure helpers) and integrates with `US1`–`US3` inside `PortfolioChatWorkspace`. `T017` (`LensSidebarSwitcher`) can run in parallel with `US1`–`US3`.
- **Phase 7 (Polish)**: Depends on all user stories complete.

### User Story Dependency Graph

```text
Phase 1 (Setup) → Phase 2 (Foundational)
                        ├──→ Phase 3 (US1: Inline 3 cards) → Phase 4 (US2: 4 prompts + Change lens) → Phase 5 (US3: 1-click submit)
                        └──→ Phase 6 (US4: T017 LensSidebarSwitcher [P]) ──────────────────────────────→ T018–T019 Wiring & Barrel
                                                                                                               ↓
                                                                                                        Phase 7 (Polish)
```

### Parallel Opportunities

- **Phase 2**: `T003` (unit tests) can be authored first, then `T004` (`lens-config.ts`) before `T005` (`lens-state.ts`).
- **Cross-Story**: Once Phase 2 finishes, `T017` (`LensSidebarSwitcher`) is in a separate file from `LensSelectionCanvas` and can be built in parallel with `US1`–`US3` (`T006`–`T015`).
- **Test Authoring**: `T006`, `T009`, `T013`, and `T016` target independent test blocks in `frontendv2/tests/e2e/lens-selection.spec.ts` and should be authored red-first before their corresponding implementation tasks.

---

## Implementation Strategy

### MVP First (User Story 1 + 2)

1. Complete Phase 1 (Setup) & Phase 2 (Foundational config + pure state + unit tests).
2. Complete Phase 3 (`US1`: non-blocking 3 inline lens cards) and validate `TC-1.2FE-01`.
3. Complete Phase 4 (`US2`: in-place 4 prompts + `Change lens`) and validate `TC-1.2FE-02` & `TC-1.2FE-05`.

### Incremental Delivery

4. Add Phase 5 (`US3`: one-click submission + double-click guard + Q3 `"recruiter"` default) → validate `TC-1.2FE-03`.
5. Add Phase 6 (`US4`: sidebar switcher across expanded/collapsed/mobile + Q1/Q2 + mid-conversation switch) → validate `TC-1.2FE-04`.
6. Finish Phase 7 (typecheck, full E2E matrix, Graphify refresh) and prepare atomic `[GL-62]` commits.

---

## Notes

- All commits follow `<type>(<scope>): [GL-62] <imperative subject>` (Constitution Principle IV).
- Strictly out of scope: live LangGraph persona system prompts (`1.6 BE`) and `localStorage` persistence of active lens (Q2).
- Verify each Jira test case (`TC-1.2FE-01`–`TC-1.2FE-05`) is traced directly to its passing test before opening a PR.
