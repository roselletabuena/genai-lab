# Quickstart Validation Guide: Inline Exploration Lens Selection & Switching

**Feature**: `006-exploration-lens-selection` | **Jira**: [GL-62](https://the-three-devsketeers.atlassian.net/browse/GL-62) | **Date**: 2026-12-23

## Prerequisites

- Node.js 20+ installed
- `frontendv2/` dependencies installed (including `005-graphite-workspace-shell` / `GL-61` shell and Tailwind CSS v4)
- Optional for live E2E streaming: `ai_services` FastAPI server (`GL-60`) running locally, or Playwright route mocking for `POST /api/chat`

## 1. Run Typecheck & Unit Tests

From `frontendv2/`:

```bash
cd frontendv2
npm run typecheck
node --test tests/unit/lens-state.test.ts
```

**Expected outcome**:
- `tsc --noEmit` exits `0` with zero errors.
- Unit tests verify:
  - `LENS_CONFIG` contains exactly 3 lenses (`recruiter`, `developer`, `client`) with exact label mappings (`Founder / Client` ↔ `Client`) and 4 valid prompts (`1..1000` chars) each.
  - `createInitialLensState()` defaults to `{ activeLens: "recruiter", canvasStep: "selecting-lens" }`.
  - `selectLensInline` and `selectLensFromSidebar` transition to `"viewing-prompts"` with the chosen `activeLens` (Clarification Q1).
  - `resetCanvasToLensCards` returns `canvasStep` to `"selecting-lens"` (`TC-1.2FE-05`).
  - `parsePersonaId` safely falls back to `"recruiter"` for invalid inputs.

## 2. Run Integration & E2E Tests (Jira Traceability)

From `frontendv2/`:

```bash
npm run dev
# In a second terminal:
npx playwright test tests/e2e/lens-selection.spec.ts
```

| Test Case | Scenario Verified | Expected Result |
| :--- | :--- | :--- |
| `TC-1.2FE-01` | Fresh session, empty chat | 3 inline cards (`Recruiter`, `Developer`, `Founder / Client`) visible; sidebar and composer immediately accept input with zero blocking overlay |
| `TC-1.2FE-02` | Click `Founder / Client` card | 4 Founder/Client prompts and `Change lens` button render in-place; sidebar switcher highlights `Client` |
| `TC-1.2FE-03` | Click first `Developer` suggested prompt | `POST /api/chat` receives `{ message: "<exact prompt text>", persona: "developer", history: [] }`; double-click emits only 1 request |
| `TC-1.2FE-04` | Thread with 2 messages (`recruiter`), switch sidebar lens to `Developer`, send `"Show me code"` | Prior 2 messages remain visible and intact; new `POST /api/chat` payload includes `persona: "developer"` and prior 2 turns in `history` |
| `TC-1.2FE-05` | Empty chat on prompts step, click `Change lens` | Canvas cleanly returns to the 3 inline lens cards |
| Clarification Q1 | Empty chat on 3 inline cards, click `Developer` in sidebar | Canvas immediately advances to Developer's 4 suggested prompts + `Change lens` button |
| Clarification Q2 | Switch lens to `Client`, reload page | Resets cleanly to the 3 inline lens cards (no `localStorage` persistence) |
| Clarification Q3 | Fresh session, type and submit `"Hello"` before picking any lens | `POST /api/chat` receives `persona: "recruiter"` |

## 3. Manual Keyboard & Responsive Smoke Check

1. **Desktop Expanded (`1280×800`)**: Press `Tab` through sidebar lens options, inline lens cards, `Change lens`, and prompt cards in both Light and Dark themes — confirm high-contrast `:focus-visible` rings and `Enter`/`Space` activation.
2. **Desktop Collapsed (`60px` rail)**: Collapse the sidebar — verify `LensSidebarSwitcher` shows compact accessible icons with zero overflow.
3. **Mobile (`390×844`)**: Open the slide-out drawer — verify `LensSidebarSwitcher` displays clearly inside the drawer and switching lenses updates the active canvas with zero horizontal scrolling.

See [data-model.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/data-model.md) and [contracts/lens-selection.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/contracts/lens-selection.md) for exact state transitions and attribute contracts.
