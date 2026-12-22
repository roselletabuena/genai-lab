# Tasks: Graphite Monochrome Responsive Workspace Shell

**Input**: Design documents from `/specs/005-graphite-workspace-shell/`
**Jira**: [GL-61](https://the-three-devsketeers.atlassian.net/browse/GL-61) (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59) | Blocks: [GL-69](https://the-three-devsketeers.atlassian.net/browse/GL-69))
**Prerequisites**: [plan.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/005-graphite-workspace-shell/plan.md), [spec.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/005-graphite-workspace-shell/spec.md), [research.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/005-graphite-workspace-shell/research.md), [data-model.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/005-graphite-workspace-shell/data-model.md), [contracts/ui-shell.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/005-graphite-workspace-shell/contracts/ui-shell.md)

**Tests**: Required per Constitution Principle I (*TDD at Public Seams — NON-NEGOTIABLE*). Write each story's test task(s) first and verify they fail before implementing the corresponding components.

**Organization**: Tasks are grouped by user story (`US1`–`US4`) so each increment can be implemented, tested, and demonstrated independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Maps to user story (`US1`, `US2`, `US3`, `US4`) in `spec.md`
- All paths are relative to repository root (`frontendv2/...`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install styling, icon, and test dependencies in the standalone `frontendv2/` package (`--no-workspaces` per `frontendv2/AGENTS.md`).

- [X] T001 Install `tailwindcss`, `@tailwindcss/postcss`, and `lucide-react` in `frontendv2/package.json` using `npm install --no-workspaces`
- [X] T002 [P] Install `@playwright/test` and Chromium browser binary as a devDependency in `frontendv2/package.json` using `npm install --no-workspaces -D` and add `"test"` / `"test:e2e"` scripts
- [X] T003 [P] Create Tailwind CSS v4 PostCSS configuration in `frontendv2/postcss.config.mjs`
- [X] T004 [P] Create Playwright configuration targeting `http://localhost:3000` (with `webServer` command `npm run dev`) in `frontendv2/playwright.config.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Design tokens, typography, pre-paint theme bootstrap, and pure theme storage utilities required by all user stories.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

- [X] T005 Implement pure `ThemeMode` (`"light" | "dark"`), `THEME_STORAGE_KEY = "roselle-theme"`, `parseThemeMode`, `readStoredTheme`, `writeStoredTheme`, and `getThemeInitScript` with `try/catch` fallback to `"light"` in `frontendv2/src/lib/theme.ts`
- [X] T006 [P] Define Tailwind CSS v4 `@import "tailwindcss"`, `@theme inline` mappings (`--font-sans`, `--font-mono`), and Graphite Monochrome CSS variables (`:root` Light: `#FFFFFF` / `#FAFAFA` / `#09090B`; `.dark` Dark: `#09090B` / `#111113` / `#FAFAFA`; muted foreground, hairline borders, hover, and high-contrast `--ring-focus`) in `frontendv2/src/app/globals.css`
- [X] T007 Create root layout loading `Geist` (`--font-geist-sans`) and `Geist_Mono` (`--font-geist-mono`) via `next/font/google`, setting `suppressHydrationWarning` on `<html>`, injecting `getThemeInitScript()` inline before paint, and applying base Graphite Monochrome body styles in `frontendv2/src/app/layout.tsx` (depends on T005, T006)

**Checkpoint**: Base app compiles, fonts load, and Graphite Monochrome Light/Dark token contract is ready.

---

## Phase 3: User Story 1 - Collapsible Desktop Navigation Sidebar (Priority: P1) 🎯 MVP

**Goal**: Visitors on desktop (`≥768px`) see the Graphite Monochrome workspace shell with a persistent left sidebar that starts expanded (`264px`) and smoothly collapses/expands between `264px` and compact icon rail (`60px`). Width state is transient (resets to expanded on reload).

**Independent Test**: At `1280×800`, click the sidebar collapse toggle twice (`TC-1.1a-01`). Sidebar transitions smoothly `264px` → `60px` → `264px` with zero clipped icons or horizontal overflow.

### Tests for User Story 1 (TDD — Write First) ⚠️

- [X] T008 [US1] Write Playwright E2E test for `TC-1.1a-01` (desktop `1280×800`, initial `data-state="expanded"` at `264px`, toggle to `collapsed` at `60px`, toggle back to `264px`, assert `scrollWidth <= innerWidth`, assert reload resets to expanded) in `frontendv2/tests/e2e/workspace-shell.spec.ts`

### Implementation for User Story 1

- [X] T009 [P] [US1] Create `Sidebar` component with desktop expanded (`w-[264px]`) and compact icon rail (`w-[60px]`) layout, `data-testid="desktop-sidebar"`, `data-state`, brand header, collapse toggle (`aria-expanded`, `"Collapse sidebar"` / `"Expand sidebar"`), optional `sidebarContent` slot, and footer slot in `frontendv2/src/features/workspace-shell/components/sidebar.tsx`
- [X] T010 [P] [US1] Create `WorkspaceHeader` component with slim Graphite Monochrome border-b bar and optional `headerContent` slot in `frontendv2/src/features/workspace-shell/components/workspace-header.tsx`
- [X] T011 [US1] Create `WorkspaceShell` client coordinator managing transient `isDesktopCollapsed` state (default `false`), composing `Sidebar`, `WorkspaceHeader`, and `<main className="min-w-0 flex-1">` slot with `overflow-x-hidden` shell root in `frontendv2/src/features/workspace-shell/components/workspace-shell.tsx` (depends on T009, T010)
- [X] T012 [US1] Create public barrel export (`WorkspaceShell`, `WorkspaceShellProps`, types) in `frontendv2/src/features/workspace-shell/index.ts` (depends on T011)
- [X] T013 [US1] Wire `WorkspaceShell` into thin Server Component page with clean Graphite Monochrome placeholder content ready for `GL-69` in `frontendv2/src/app/page.tsx` (depends on T012)

**Checkpoint**: User Story 1 (`TC-1.1a-01`) passes independently on desktop (`1280×800`).

---

## Phase 4: User Story 2 - Mobile Slide-Out Navigation Drawer (Priority: P1)

**Goal**: Visitors on mobile (`<768px`) see full-width content with zero horizontal overflow, tap the header menu button to slide in the navigation drawer with dimmed backdrop and explicit close button, and dismiss via backdrop click, close button, `Escape`, or viewport resize to `≥768px`.

**Independent Test**: At `390×844`, confirm zero horizontal overflow, open drawer via menu icon, dismiss via backdrop, close button, and `Escape` (`TC-1.1a-02`), and verify resizing from `390px` to `1024px` dismisses the drawer cleanly.

### Tests for User Story 2 (TDD — Write First) ⚠️

- [X] T014 [US2] Add Playwright E2E tests for `TC-1.1a-02` (mobile `390×844`, menu button opens `id="mobile-nav-drawer"`, backdrop click dismisses, close button dismisses, `Escape` dismisses and restores focus to menu button, `scrollWidth <= innerWidth` in all states, resize across `768px` clears backdrop/drawer) in `frontendv2/tests/e2e/workspace-shell.spec.ts`

### Implementation for User Story 2

- [X] T015 [US2] Add mobile menu trigger button (`md:hidden`, `aria-label="Open navigation menu"`, `aria-expanded`, `aria-controls="mobile-nav-drawer"`, forwarded ref for focus restoration) in `frontendv2/src/features/workspace-shell/components/workspace-header.tsx`
- [X] T016 [US2] Extend `Sidebar` to support mobile drawer mode (`role="dialog"`, `aria-modal="true"`, `aria-label="Navigation menu"`, explicit close button with `aria-label="Close navigation menu"`, smooth `motion-reduce:transition-none` slide) in `frontendv2/src/features/workspace-shell/components/sidebar.tsx`
- [X] T017 [US2] Add `isMobileDrawerOpen` state, dimmed backdrop (`data-testid="mobile-drawer-backdrop"`), `Escape` key handler restoring focus to menu trigger ref, body scroll lock while open, and `window.matchMedia("(min-width: 768px)")` resize cleanup in `frontendv2/src/features/workspace-shell/components/workspace-shell.tsx` (depends on T015, T016)

**Checkpoint**: User Stories 1 and 2 (`TC-1.1a-01`, `TC-1.1a-02`) both pass independently.

---

## Phase 5: User Story 3 - Light & Dark Graphite Monochrome Theme Toggle (Priority: P2)

**Goal**: Visitors can switch between Light (`#FFFFFF`/`#FAFAFA`/`#09090B`) and Dark (`#09090B`/`#111113`/`#FAFAFA`) Graphite Monochrome themes via a toggle placed in the **sidebar footer** (icon-only when desktop sidebar is collapsed to `60px`; inside the slide-out drawer on mobile `<768px`), defaulting to Light mode on first visit and persisting across reloads in `localStorage`.

**Independent Test**: Run `npm test` for theme helper unit tests and `TC-1.1a-03` E2E test (verify default Light `#FFFFFF` even with OS dark preference, toggle to Dark `#09090B`, reload page, confirm Dark persists).

### Tests for User Story 3 (TDD — Write First) ⚠️

- [X] T018 [P] [US3] Write unit tests for `parseThemeMode`, `readStoredTheme` (empty/invalid/throwing `localStorage` falls back to `"light"`), `writeStoredTheme` (ignores storage exceptions), and `getThemeInitScript` in `frontendv2/tests/unit/theme.test.ts`
- [X] T019 [P] [US3] Add Playwright E2E tests for `TC-1.1a-03` (default Light `#FFFFFF` with cleared `localStorage`, toggle inside sidebar footer switches immediately to `#09090B` / `#111113` / `#FAFAFA`, persists across reload, works when `localStorage` throws `SecurityError`, icon remains accessible when desktop sidebar is collapsed to `60px`) in `frontendv2/tests/e2e/workspace-shell.spec.ts`

### Implementation for User Story 3

- [X] T020 [US3] Implement `useTheme` client hook syncing React state, `document.documentElement.classList.toggle("dark", ...)`, and safe `readStoredTheme`/`writeStoredTheme` in `frontendv2/src/features/workspace-shell/hooks/use-theme.ts` (depends on T005)
- [X] T021 [US3] Implement `ThemeToggle` component rendering Sun/Moon icon (`lucide-react`), `aria-pressed={theme === "dark"}`, dynamic accessible label (`"Switch to dark mode"` / `"Switch to light mode"`), optional label hidden cleanly when `compact={true}`, and high-contrast focus ring in `frontendv2/src/features/workspace-shell/components/theme-toggle.tsx` (depends on T020)
- [X] T022 [US3] Mount `ThemeToggle` inside the sidebar footer (passing `compact={isDesktopCollapsed}` on desktop and `compact={false}` inside mobile drawer) in `frontendv2/src/features/workspace-shell/components/sidebar.tsx` and export `ThemeToggle`, `useTheme`, and `ThemeMode` from `frontendv2/src/features/workspace-shell/index.ts` (depends on T021)

**Checkpoint**: Unit tests and `TC-1.1a-01`–`TC-1.1a-03` all pass independently.

---

## Phase 6: User Story 4 - Keyboard Navigation & Visible Focus Accessibility (Priority: P2)

**Goal**: Every interactive button in the sidebar and header is reachable via `Tab`, exposes a clear accessible name (including icon-only collapsed rail controls), and displays a high-contrast visible focus ring in both Light and Dark themes.

**Independent Test**: Run `TC-1.1a-04` E2E test tabbing through all interactive header and sidebar controls in both Light and Dark modes, verifying logical focus order and non-zero visible focus ring styles.

### Tests for User Story 4 (TDD — Write First) ⚠️

- [X] T023 [US4] Add Playwright E2E test for `TC-1.1a-04` (desktop `1280×800` in both Light and Dark themes: press `Tab` through collapse toggle and theme toggle, assert every focused button has a visible outline/ring style and non-empty accessible name; repeat in collapsed `60px` state) in `frontendv2/tests/e2e/workspace-shell.spec.ts`

### Implementation for User Story 4

- [X] T024 [US4] Standardize `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]` (and header offset token) and add `title` tooltips on collapsed `60px` icon controls across `frontendv2/src/features/workspace-shell/components/sidebar.tsx`, `frontendv2/src/features/workspace-shell/components/workspace-header.tsx`, and `frontendv2/src/features/workspace-shell/components/theme-toggle.tsx`

**Checkpoint**: All four user stories (`TC-1.1a-01`–`TC-1.1a-04`) pass independently.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verify type safety, production build, unit + E2E test suites, and code formatting compliance.

- [X] T025 [P] Verify TypeScript strict compilation (`npm run typecheck`) and production Turbopack build (`npm run build`) inside `frontendv2/`
- [X] T026 [P] Verify unit tests (`npm test`) and Playwright E2E suite (`npm run test:e2e`) pass all scenarios from `specs/005-graphite-workspace-shell/quickstart.md`
- [X] T027 Run Prettier check/format against all new/modified files in `frontendv2/` matching root `.prettierrc` and confirm zero uncommitted secrets or unintended files

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Phase 1 (`tailwindcss`, `lucide-react`, `postcss.config.mjs`). **Blocks all user stories.**
- **US1 (Phase 3 — P1 MVP)**: Depends on Phase 2.
- **US2 (Phase 4 — P1)**: Depends on US1 (`sidebar.tsx`, `workspace-header.tsx`, `workspace-shell.tsx`).
- **US3 (Phase 5 — P2)**: `use-theme.ts` and unit tests depend only on Phase 2 (`T005`); mounting `ThemeToggle` in `sidebar.tsx` runs after US2 edits settle (or cleanly in sequence).
- **US4 (Phase 6 — P2)**: Runs after US1–US3 so all interactive controls are present for focus-ring verification.
- **Polish (Phase 7)**: Depends on Phases 3–6.

### Parallel Opportunities

- Phase 1: `T002`, `T003`, `T004` can run in parallel after or alongside `T001`.
- Phase 2: `T005` and `T006` can run in parallel.
- Phase 3 (US1): `T009` (`sidebar.tsx`) and `T010` (`workspace-header.tsx`) can run in parallel after `T008`.
- Phase 5 (US3): `T018` (unit tests) and `T019` (E2E test) can run in parallel.
- Phase 7: `T025` and `T026` can run in parallel once code is complete.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (Setup) + Phase 2 (Foundational).
2. Complete Phase 3 (US1 — desktop collapsible sidebar `264px` ↔ `60px`).
3. Validate `TC-1.1a-01` independently.

### Full Story Delivery (`GL-61`)

1. Phase 1 + Phase 2 → Foundation ready.
2. Phase 3 (US1) → `TC-1.1a-01` green.
3. Phase 4 (US2) → `TC-1.1a-02` green.
4. Phase 5 (US3) → Unit tests + `TC-1.1a-03` green.
5. Phase 6 (US4) → `TC-1.1a-04` green.
6. Phase 7 (Polish) → Typecheck, build, E2E, and Prettier clean.
