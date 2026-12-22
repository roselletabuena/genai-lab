# Research & Technical Decisions: Inline Exploration Lens Selection & Switching

**Feature**: `006-exploration-lens-selection` | **Jira**: [GL-62](https://the-three-devsketeers.atlassian.net/browse/GL-62) | **Date**: 2026-12-23

## Decision 1: Feature Slice Placement & Shell Integration

- **Decision**: Add lens selection inside the `frontendv2/src/features/portfolio-chat/` feature slice, exposing the sidebar switcher through a composable component (`LensSidebarSwitcher`) passed into `WorkspaceShell`'s `sidebarContent` prop (defined in `005-graphite-workspace-shell`), and rendering the inline lens cards / suggested prompts directly inside the empty-chat canvas of the portfolio chat experience.
- **Rationale**: Keeps lens selection tightly cohesive with the chat state (`messages`, `activeLens`, `canvasStep`, `submitMessage`) without creating circular imports between sibling features. Follows `frontendv2/AGENTS.md` Rule 2 (Feature Isolation) and Rule 1 (Thin `src/app/`).
- **Alternatives considered**:
  - Separate `src/features/exploration-lens/` feature slice — rejected because it would force prop-drilling or global context purely to share `activeLens` and `submitPrompt` with `portfolio-chat`.
  - Storing lens state inside `workspace-shell` — rejected because `workspace-shell` (`GL-61`) is deliberately domain-agnostic layout chrome.

## Decision 2: Pure State Model & Reducers (Session-Only, Zero Storage)

- **Decision**: Model lens state with a small pure TypeScript module (`src/features/portfolio-chat/lens-config.ts` and `src/features/portfolio-chat/lens-state.ts`) containing:
  - Canonical `LENS_CONFIG` array with the 3 lenses (`recruiter`, `developer`, `client`), their canvas labels (`Recruiter`, `Developer`, `Founder / Client`), sidebar labels (`Recruiter`, `Developer`, `Client`), short descriptions, and 4 curated suggested prompts each (12 total).
  - Pure `LensState` (`{ activeLens: PersonaId; canvasStep: "selecting-lens" | "viewing-prompts"; isExplicitlySelected: boolean }`) initialized to `{ activeLens: "recruiter", canvasStep: "selecting-lens", isExplicitlySelected: false }`.
  - Pure transition helpers: `selectLensInline(state, lens)`, `selectLensFromSidebar(state, lens)`, `resetCanvasToLensCards(state)`.
- **Rationale**:
  - Aligns with Clarifications Q1 (sidebar click on empty chat advances straight to `viewing-prompts` with 4 prompts + `Change lens`), Q2 (strictly session-only; no `localStorage` persistence so full reload resets to the 3 inline cards), and Q3 (default unguided submit uses `"recruiter"`).
  - Pure transitions are trivially unit-testable with `node --test` at the public seam with zero React mocking required.
- **Alternatives considered**:
  - Persisting `activeLens` in `localStorage` — rejected per Clarification Q2.
  - Using React Context across the entire app — unnecessary while `PortfolioChatWorkspace` owns both the `sidebarContent` render slot and the main chat canvas inside the client boundary.

## Decision 3: Double-Submission Guard on Suggested Prompts

- **Decision**: Gate suggested prompt submission with an explicit synchronous guard (`inFlightRef` boolean lock or `isSubmitting` check passed from the chat submit controller) before clearing the empty canvas and invoking `POST /api/chat`.
- **Rationale**: Rapid double-clicks in the same tick can fire two `onClick` events before React re-renders the disabled state. A synchronous ref check combined with `disabled={isSubmitting}` guarantees exactly one user message and one `POST /api/chat` request per click (`FR-007`).
- **Alternatives considered**:
  - Relying solely on React `useState` `isSubmitting` flag — vulnerable to same-tick double-click races.

## Decision 4: Label & Contract Mapping Consistency

- **Decision**: Define `PersonaId = "recruiter" | "developer" | "client"` as a strict discriminated union matching the backend `POST /api/chat` Zod/Pydantic contract from `004-portfolio-sse-chat` (`GL-60`). Derive both canvas display labels and sidebar switcher labels from `LENS_CONFIG` so labels can never drift.
- **Rationale**: Satisfies Constitution Principle III (Strict Schema Validation & Contract Boundaries) and `FR-005` (`Founder / Client` ↔ `Client` ↔ `"client"`).
- **Alternatives considered**:
  - Hardcoding label strings separately in canvas cards and sidebar switcher — prone to drift.

## Decision 5: Sidebar Collapsed Rail (`60px`) & Mobile Drawer Compatibility

- **Decision**: In `LensSidebarSwitcher`, accept `isCollapsed?: boolean` (or adapt via Tailwind / container styling from `WorkspaceShell`). When expanded (`264px`) or inside the mobile drawer, render a segmented or stacked 3-option radio group (`role="radiogroup"`). When desktop sidebar is collapsed (`60px`), render compact accessible icon triggers (with `aria-label` and `title` tooltip matching the sidebar label, `aria-checked`, and visible `:focus-visible` ring).
- **Rationale**: Preserves Graphite Monochrome refinement and prevents horizontal overflow across `1280px` expanded, `60px` collapsed rail, and `390px` mobile drawer (`FR-013`).
- **Alternatives considered**:
  - Hiding the lens switcher entirely when collapsed — rejected because `FR-008` requires switching anytime without forcing users to expand the sidebar first.

## Decision 6: Integration Boundary with `GL-69` (1.1b FE)

- **Decision**: Define a minimal `LensSelectionCanvas` and `LensSidebarSwitcher` interface that plugs cleanly into `GL-69`'s chat composer and `POST /api/chat` SSE submit callback (`onSubmitPrompt: (prompt: string, persona: PersonaId) => Promise<void> | void`). When `GL-69` is not yet merged, unit/integration tests verify the contract directly via a stub `onSubmitPrompt` spy and `fetch` mock for `POST /api/chat`.
- **Rationale**: Keeps `GL-62` cleanly decoupled and testable regardless of `GL-69` branch timing, while matching the exact `POST /api/chat` payload `{ message, persona, history }` from `GL-60`.
- **Alternatives considered**:
  - Re-implementing SSE streaming inside `GL-62` — rejected because streaming is owned by `GL-69`.

## Decision 7: Testing Strategy

- **Decision**:
  - **Unit tests (`node --test`)**: Test `lens-config.ts` invariants (3 lenses, 4 prompts each, exact label/id mappings) and `lens-state.ts` pure transitions (`TC-1.2FE-05` + Q1/Q2/Q3 defaults).
  - **Integration tests (React Testing Library / Vitest or Playwright component/route intercept)**: Verify `TC-1.2FE-02`, `TC-1.2FE-03`, and `TC-1.2FE-04` including mocked `POST /api/chat` payload assertions (`persona: "developer"`, `persona: "client"`, preserved prior 2 messages).
  - **E2E tests (Playwright)**: Verify `TC-1.2FE-01` (fresh session empty chat shows 3 cards; composer accepts input immediately) plus keyboard navigation and Light/Dark focus rings.
- **Rationale**: Directly covers all 5 Jira test cases (`TC-1.2FE-01` through `TC-1.2FE-05`) at their specified levels while adhering to Constitution Principle I (TDD at Public Seams).
