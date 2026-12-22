# Phase 0 Research: Graphite Monochrome Responsive Workspace Shell

**Feature**: `005-graphite-workspace-shell` | **Jira**: [GL-61](https://the-three-devsketeers.atlassian.net/browse/GL-61) | **Date**: 2026-12-23

## Decision 1: Styling System & Design Tokens

- **Decision**: Use **Tailwind CSS v4** (`tailwindcss` + `@tailwindcss/postcss`) paired with CSS custom properties for Light and Dark Graphite Monochrome themes in `frontendv2/src/app/globals.css`.
- **Rationale**:
  - Matches the repository Constitution (`Tailwind CSS v4 with Shadcn/Radix UI component primitives`).
  - Allows zero-runtime theme switching by toggling the `.dark` class on `<html>` and referencing semantic variables (`--bg-base`, `--bg-surface`, `--fg-primary`, `--fg-muted`, `--border-subtle`, `--ring-focus`).
  - Keeps Light (`#FFFFFF` / `#FAFAFA` / `#09090B`) and Dark (`#09090B` / `#111113` / `#FAFAFA`) tokens strictly centralized in one stylesheet.
- **Alternatives considered**:
  - CSS Modules only — rejected because it diverges from the Constitution and slows future `GL-69` / Shadcn UI primitive adoption.
  - CSS-in-JS runtime library — rejected due to React 19 Server Component friction and unnecessary client bundle overhead.

## Decision 2: Icon Library

- **Decision**: Install `lucide-react` inside `frontendv2/` (using `npm install --no-workspaces`) for crisp monochrome icons (`PanelLeftClose`, `PanelLeftOpen`, `Menu`, `X`, `Sun`, `Moon`).
- **Rationale**: Consistent with the existing `frontend/` app, lightweight tree-shakeable SVG icons, full `aria-hidden` compatibility inside labeled accessible buttons.
- **Alternatives considered**:
  - Hand-authored inline SVGs — viable for 4–6 icons, but `lucide-react` matches repository conventions and directly serves `GL-69` and subsequent stories.

## Decision 3: Typography (`Geist` + `Geist Mono`)

- **Decision**: Load `Geist` and `Geist_Mono` via `next/font/google` in `frontendv2/src/app/layout.tsx`, attaching CSS variables `--font-geist-sans` and `--font-geist-mono` to `<html>`.
- **Rationale**: Built into Next.js 16 with automatic self-hosting, zero CLS, and direct mapping into Tailwind v4 `@theme inline` (`--font-sans` / `--font-mono`).
- **Alternatives considered**:
  - External `<link>` stylesheet from Google Fonts — rejected due to network latency, privacy leakage, and layout shift risk.

## Decision 4: Theme Persistence & Anti-Flash Hydration

- **Decision**:
  - Canonical `localStorage` key: `"roselle-theme"` with allowed values `"light" | "dark"`.
  - Default when missing, invalid, or storage throws: `"light"` (per `spec.md` Q1 clarification and `TC-1.1a-03`).
  - Inline synchronous bootstrap script in `src/app/layout.tsx` (with `suppressHydrationWarning` on `<html>`) reads `localStorage.getItem("roselle-theme")` inside a `try/catch` and sets the `dark` class on `document.documentElement` before first paint.
  - Client `useTheme` hook manages React state, DOM class updates, and `try/catch`-wrapped `localStorage.setItem`.
- **Rationale**: Eliminates flash of Light theme when reloading in Dark mode (`TC-1.1a-03`) and handles restricted/incognito storage gracefully (`FR-009`) without adding a third-party dependency like `next-themes`.
- **Alternatives considered**:
  - `next-themes` — unnecessary abstraction for a strict two-mode (`light` / `dark`) shell with Light default and no system-preference auto-switching.
  - Effect-only theme read — rejected because it causes a visible flash of `#FFFFFF` on Dark reload.

## Decision 5: Responsive Sidebar & Mobile Drawer State

- **Decision**:
  - Single breakpoint at `768px` (`md:` in Tailwind CSS v4).
  - Desktop (`≥768px`): transient `isCollapsed` boolean state defaulting to `false` (`264px` expanded; `60px` collapsed icon rail) — not persisted across reload (per `spec.md` Q3 clarification).
  - Mobile (`<768px`): transient `isMobileDrawerOpen` boolean defaulting to `false`; renders fixed slide-out drawer with dimmed backdrop, close button, and `Escape` key handler that restores focus to the header menu trigger button.
  - Use `window.matchMedia("(min-width: 768px)")` listener to auto-close the mobile drawer when resizing up to desktop, clearing any body scroll lock.
  - Theme toggle sits in the **sidebar footer** (per `spec.md` Q2 clarification): visible as an icon-only button when desktop sidebar is collapsed (`60px`), and inside the drawer footer on mobile (`<768px`).
- **Rationale**: Simple, predictable state model with zero hydration drift between server and client.
- **Alternatives considered**:
  - Persisting sidebar width in `localStorage` — explicitly rejected during `/speckit-clarify` (Q3: Option A).
  - Header-mounted theme toggle — explicitly rejected during `/speckit-clarify` (Q2: Option B).

## Decision 6: Testing Strategy

- **Decision**:
  - **Unit tests** (Node native test runner `node --test` or `tsx --test`) for pure theme parsing/fallback helpers (`src/lib/theme.ts`).
  - **Playwright E2E tests** covering `TC-1.1a-01` through `TC-1.1a-04` at `1280px` desktop and `390px` mobile viewports, verifying computed widths (`264px` / `60px`), `0px` horizontal overflow, `#09090B` dark background across reload, and visible `:focus-visible` outlines on every interactive button via `Tab`.
- **Rationale**: Directly validates every AC and Test Case from `GL-61` in a real browser where CSS layout, media queries, `localStorage`, and keyboard focus rings actually behave as users experience them.
- **Alternatives considered**:
  - jsdom-only tests — insufficient for verifying computed pixel widths (`264px`/`60px`), horizontal overflow, and real CSS focus-ring rendering.
