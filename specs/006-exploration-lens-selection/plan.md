# Implementation Plan: Inline Exploration Lens Selection & Switching

**Branch**: `006-exploration-lens-selection` | **Date**: 2026-12-23 | **Spec**: [spec.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/006-exploration-lens-selection/spec.md)

**Input**: Feature specification from `/specs/006-exploration-lens-selection/spec.md` (Jira: [GL-62](https://the-three-devsketeers.atlassian.net/browse/GL-62), Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59), Blocked by: [GL-69](https://the-three-devsketeers.atlassian.net/browse/GL-69), Blocks: [GL-65](https://the-three-devsketeers.atlassian.net/browse/GL-65), [GL-66](https://the-three-devsketeers.atlassian.net/browse/GL-66), [GL-72](https://the-three-devsketeers.atlassian.net/browse/GL-72))

## Summary

Implement non-blocking inline exploration lens selection and anytime sidebar switching inside `frontendv2/src/features/portfolio-chat/`. On an empty chat, visitors see 3 inline lens cards (**Recruiter**, **Developer**, **Founder / Client**) while the sidebar and composer stay immediately usable. Clicking any lens card—or picking a lens in the sidebar switcher—transitions the empty canvas in-place to 4 tailored suggested prompts plus a **Change lens** return button. Clicking a prompt submits its exact text immediately to `POST /api/chat` with `persona: "recruiter" | "developer" | "client"` (with a synchronous double-click guard). Switching lenses mid-conversation preserves all prior messages intact and applies the new `persona` to subsequent sends. Lens state is strictly session-only (no `localStorage`), defaulting to `"recruiter"` for unguided composer submissions.

## Technical Context

**Language/Version**: TypeScript 7.1+ (strict mode) on Node.js 20+

**Primary Dependencies**: Next.js 16.5 (App Router, Turbopack), React 19.3, Tailwind CSS v4 & `lucide-react` (introduced by `005-graphite-workspace-shell` / `GL-61` in `frontendv2/` with `--no-workspaces`); zero new runtime packages required for `GL-62`

**Storage**: None (strictly session-only client React state; no `localStorage` persistence per Clarification Q2)

**Testing**: Node native test runner (`node --test`) for pure config/state helpers (`lens-config.ts`, `lens-state.ts`) + Playwright E2E/integration tests covering `TC-1.2FE-01` through `TC-1.2FE-05` and Clarifications Q1–Q3

**Target Platform**: Modern desktop (`≥768px`, expanded `264px` & collapsed `60px` rail) and mobile (`<768px`, slide-out drawer) browsers

**Project Type**: Standalone greenfield Next.js web frontend (`frontendv2/`)

**Performance Goals**: Instantaneous in-place step transitions (`<100ms`, zero page reload, zero layout shift); synchronous double-click guard preventing duplicate requests

**Constraints**: Non-blocking empty-chat UX (composer usable immediately on load); zero horizontal overflow across all viewport/sidebar states; strict alignment with `POST /api/chat` payload `{ message, persona, history }` from `GL-60`; out-of-scope live LangGraph persona system prompts (`1.6 BE`) excluded

**Scale/Scope**: 1 vertical feature slice extension (`src/features/portfolio-chat/`), ~5 focused source modules + unit and Playwright test suites

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Verification / Notes |
| :--- | :--- | :--- |
| **I. TDD at Public Seams** | PASS | Tests target public seams: pure `lens-config.ts` / `lens-state.ts` transitions (`node --test`) and rendered DOM/accessibility + `POST /api/chat` payload contract via Playwright (`TC-1.2FE-01`–`TC-1.2FE-05`). |
| **II. Isolated Worktrees & Zero Main Contamination** | PASS | Implementation must occur inside an isolated git worktree branched off `origin/main` named `feat/GL-62-exploration-lens-selection`. |
| **III. Strict Schema Validation & Contract Boundaries** | PASS | `PersonaId` union (`"recruiter" \| "developer" \| "client"`) and `parsePersonaId` strictly guard contract boundaries; prompt lengths validated against `GL-60`'s `1..1000` char rule; zero `any`. |
| **IV. Atomic Commits & Jira Traceability** | PASS | Conventional commits with `[GL-62]` separating lens model/config, components, chat wiring, and tests. |
| **V. Cloud-Native & LocalStack Parity** | N/A (UI-only) | Pure client UI feature interacting only with `POST /api/chat` (`GL-60`). |
| **frontendv2 Architecture Rules** | PASS | Thin `src/app/`; domain logic isolated in `src/features/portfolio-chat/`; consumes `WorkspaceShell` (`sidebarContent` + `children`) without reaching into `workspace-shell` internals; `"use client"` pushed to interactive leaf components. |

*Post-Design Re-check*: All gates remain **PASS**. Zero violations requiring Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/006-exploration-lens-selection/
├── plan.md                      # This implementation plan
├── research.md                  # Phase 0 architectural & UX decisions
├── data-model.md                # Entities, canonical mapping & state transitions
├── quickstart.md                # Validation commands & Jira TC matrix
├── contracts/
│   └── lens-selection.md        # Public exports, props, DOM/a11y & payload contract
├── checklists/
│   └── requirements.md          # Spec quality validation checklist (16/16 pass)
└── tasks.md                     # Phase 2 task list (generated by /speckit-tasks)
```

### Source Code (`frontendv2/`)

```text
frontendv2/
├── src/
│   └── features/
│       └── portfolio-chat/
│           ├── index.ts                              # Public barrel exports (re-exports lens types/components)
│           ├── lens-config.ts                        # LENS_CONFIG (3 lenses × 4 prompts), labels, DEFAULT_PERSONA
│           ├── lens-state.ts                         # Pure LensState transitions & parsePersonaId guard
│           └── components/
│               ├── lens-selection-canvas.tsx         # Client: 3 inline cards ↔ 4 prompts + "Change lens"
│               └── lens-sidebar-switcher.tsx         # Client: radio-group switcher (expanded, collapsed 60px, mobile)
└── tests/
    ├── unit/
    │   └── lens-state.test.ts                        # Unit tests: config invariants, transitions, TC-1.2FE-05
    └── e2e/
        └── lens-selection.spec.ts                    # Playwright tests: TC-1.2FE-01 to TC-1.2FE-05 + Q1–Q3
```

**Structure Decision**: Extends the existing `frontendv2/src/features/portfolio-chat/` slice documented in `frontendv2/AGENTS.md` so lens state stays cohesive with chat submission (`GL-69`) and plugs directly into `WorkspaceShell`'s `sidebarContent` and `children` slots (`GL-61`).

## Complexity Tracking

No Constitution violations — no extra abstractions, contexts, or dependencies introduced.
