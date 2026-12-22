# Data Model: Inline Exploration Lens Selection & Switching

**Feature**: `006-exploration-lens-selection` | **Jira**: [GL-62](https://the-three-devsketeers.atlassian.net/browse/GL-62) | **Date**: 2026-12-23

This feature is purely client-side UI state layered on top of the existing `POST /api/chat` contract (`004-portfolio-sse-chat` / `GL-60`). No server database tables or browser `localStorage` keys are added (session-only per Clarification Q2).

## 1. Entities & Types

### `PersonaId`
Strict union matching the backend `POST /api/chat` `persona` field:

```ts
export type PersonaId = "recruiter" | "developer" | "client";
```

### `CanvasStep`
Controls which view renders inside an empty chat canvas (`messages.length === 0`):

```ts
export type CanvasStep = "selecting-lens" | "viewing-prompts";
```

### `SuggestedPrompt`
A single-click starter prompt belonging to an exploration lens:

| Field | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Unique across all 12 prompts (e.g., `"dev-1"`) | Stable key for rendering & test targeting |
| `label` | `string` | Non-empty, concise display text | Short prompt title/text shown on the card |
| `prompt` | `string` | Non-empty, trimmed, `<= 1000` chars (matches `GL-60`) | Exact message submitted to `POST /api/chat` |

### `ExplorationLens`
Canonical definition for each supported lens:

| Field | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `PersonaId` | Unique (`"recruiter" \| "developer" \| "client"`) | Outgoing `persona` payload value |
| `canvasLabel` | `string` | Non-empty | Label shown on inline empty-chat card |
| `sidebarLabel` | `string` | Non-empty | Compact label shown in sidebar switcher |
| `description` | `string` | Non-empty, concise | 1-line summary of what this lens focuses on |
| `prompts` | `readonly [SuggestedPrompt, SuggestedPrompt, SuggestedPrompt, SuggestedPrompt]` | Exactly 4 items | Curated starter prompts for this lens |

### Canonical Mapping Table

| `id` (`PersonaId`) | `canvasLabel` | `sidebarLabel` | Prompt Count |
| :--- | :--- | :--- | :--- |
| `"recruiter"` | `Recruiter` | `Recruiter` | 4 |
| `"developer"` | `Developer` | `Developer` | 4 |
| `"client"` | `Founder / Client` | `Client` | 4 |

### `LensState`
Transient client-side state (session-only, never persisted to `localStorage`):

| Field | Type | Initial Value | Description |
| :--- | :--- | :--- | :--- |
| `activeLens` | `PersonaId` | `"recruiter"` | Lens sent with outgoing chat messages (Q3 default) |
| `canvasStep` | `CanvasStep` | `"selecting-lens"` | Current empty-chat step (`3 cards` vs `4 prompts + Change lens`) |

## 2. State Transitions

| Trigger | Precondition | Next `activeLens` | Next `canvasStep` | Side Effects |
| :--- | :--- | :--- | :--- | :--- |
| Initial load / full reload | Any | `"recruiter"` | `"selecting-lens"` | None (Q2: session-only) |
| Click inline lens card `L` | `messages.length === 0`, `canvasStep === "selecting-lens"` | `L` | `"viewing-prompts"` | Sidebar switcher highlights `L` |
| Click `Change lens` | `messages.length === 0`, `canvasStep === "viewing-prompts"` | *(unchanged)* | `"selecting-lens"` | 3 inline cards reappear cleanly (`TC-1.2FE-05`) |
| Click sidebar lens `L` | `messages.length === 0` (either step) | `L` | `"viewing-prompts"` | Q1: empty canvas immediately shows `L`'s 4 prompts + `Change lens` |
| Click sidebar lens `L` | `messages.length > 0` | `L` | *(ignored while chat active)* | Existing messages preserved verbatim; future sends use `persona: L` (`TC-1.2FE-04`) |
| Click suggested prompt `P` | `messages.length === 0`, `canvasStep === "viewing-prompts"` | *(unchanged)* | *(chat active)* | Submits `P.prompt` with `persona: activeLens` once (double-click guarded) |
| Composer submit before picking lens | `messages.length === 0`, `canvasStep === "selecting-lens"` | `"recruiter"` (default) | *(chat active)* | Submits typed message with `persona: "recruiter"` (Q3) |

## 3. Validation Rules

- `parsePersonaId(value: unknown): PersonaId` returns `value` if it is `"recruiter"`, `"developer"`, or `"client"`; otherwise falls back safely to `"recruiter"`.
- Every `SuggestedPrompt.prompt` MUST satisfy `prompt.trim().length > 0` and `prompt.length <= 1000` to comply with `POST /api/chat` (`GL-60`).
- Every lens in `LENS_CONFIG` MUST have exactly `4` suggested prompts (`prompts.length === 4`).
- Total lenses MUST be exactly `3`, in order: `recruiter`, `developer`, `client`.
