# UI & Integration Contract: Exploration Lens Selection & Switching

**Feature**: `006-exploration-lens-selection` | **Jira**: [GL-62](https://the-three-devsketeers.atlassian.net/browse/GL-62) | **Date**: 2026-12-23

This contract defines the component props, DOM/accessibility attributes, and backend request payload alignment used by `frontendv2/src/features/portfolio-chat/` and automated tests (`TC-1.2FE-01` – `TC-1.2FE-05`).

## 1. Module Public Exports (`@/features/portfolio-chat`)

| Export | Kind | Responsibility |
| :--- | :--- | :--- |
| `LENS_CONFIG` | Constant | Readonly tuple of the 3 `ExplorationLens` definitions (each with 4 `SuggestedPrompt` items). |
| `DEFAULT_PERSONA` | Constant | `"recruiter"` (Clarification Q3). |
| `PersonaId` | Type | `"recruiter" \| "developer" \| "client"` |
| `CanvasStep` | Type | `"selecting-lens" \| "viewing-prompts"` |
| `LensState` | Interface | `{ activeLens: PersonaId; canvasStep: CanvasStep }` |
| `createInitialLensState` | Function | Returns `{ activeLens: "recruiter", canvasStep: "selecting-lens" }`. |
| `selectLensInline` | Function | Pure transition: sets `activeLens` and `canvasStep: "viewing-prompts"`. |
| `selectLensFromSidebar` | Function | Pure transition: sets `activeLens` and `canvasStep: "viewing-prompts"`. |
| `resetCanvasToLensCards` | Function | Pure transition: keeps `activeLens` and sets `canvasStep: "selecting-lens"`. |
| `parsePersonaId` | Function | Validates unknown value against `PersonaId`, defaulting to `"recruiter"`. |
| `LensSelectionCanvas` | Client Component | Renders either the 3 inline lens cards or the 4 suggested prompts + `Change lens` button inside an empty chat canvas. |
| `LensSidebarSwitcher` | Client Component | Persistent sidebar switcher (`Recruiter`, `Developer`, `Client`), compatible with expanded (`264px`), collapsed (`60px`), and mobile drawer states. |

## 2. Component Props Contracts

### `LensSelectionCanvasProps`
```ts
export interface LensSelectionCanvasProps {
  activeLens: PersonaId;
  canvasStep: CanvasStep;
  isSubmitting?: boolean;
  onSelectLens: (lens: PersonaId) => void;
  onChangeLens: () => void;
  onSubmitPrompt: (prompt: string, persona: PersonaId) => void | Promise<void>;
}
```

### `LensSidebarSwitcherProps`
```ts
export interface LensSidebarSwitcherProps {
  activeLens: PersonaId;
  isCollapsed?: boolean;
  onSelectLens: (lens: PersonaId) => void;
}
```

## 3. Outgoing Backend Payload Contract (`POST /api/chat` from `GL-60`)

When a visitor clicks a suggested prompt or sends a message from the composer:

```json
{
  "message": "<exact prompt text or user message>",
  "persona": "recruiter" | "developer" | "client",
  "history": [
    { "role": "user" | "assistant", "content": "<prior message content>" }
  ]
}
```

- First message from a suggested prompt sends `history: []` and `persona: activeLens`.
- Mid-conversation message after switching sidebar lens from `recruiter` to `developer` sends the existing prior turns in `history` intact and `persona: "developer"`.

## 4. DOM & Accessibility Contract (Used by `TC-1.2FE-01` – `TC-1.2FE-05`)

| Element / Control | Required Attribute / Behavior | Notes |
| :--- | :--- | :--- |
| Lens cards container | `data-testid="lens-cards-grid"` | Rendered when `messages.length === 0 && canvasStep === "selecting-lens"` |
| Individual inline lens card | `button`, `data-testid="lens-card-{id}"`, displays `canvasLabel` (`Recruiter`, `Developer`, `Founder / Client`) and description, visible focus ring | 3 cards total; non-blocking (composer stays enabled) |
| Suggested prompts container | `data-testid="suggested-prompts-grid"`, `data-active-lens="{id}"` | Rendered when `messages.length === 0 && canvasStep === "viewing-prompts"` |
| Individual prompt card | `button`, `data-testid="prompt-card-{prompt.id}"`, displays exact prompt text, disabled while `isSubmitting` | 4 cards per lens; synchronous ref guard prevents duplicate submits |
| `Change lens` button | `button`, accessible text `"Change lens"`, `data-testid="change-lens-button"` | Returns canvas cleanly to `lens-cards-grid` |
| Sidebar lens switcher | `role="radiogroup"`, `aria-label="Exploration lens"`, `data-testid="sidebar-lens-switcher"` | Placed in `WorkspaceShell` `sidebarContent` |
| Sidebar lens option | `role="radio"`, `aria-checked={activeLens === id}`, `data-testid="sidebar-lens-{id}"`, visible label `sidebarLabel` (`Recruiter`, `Developer`, `Client`) when expanded; `aria-label` + `title` icon button when collapsed (`60px`) | Switching preserves existing thread messages |
