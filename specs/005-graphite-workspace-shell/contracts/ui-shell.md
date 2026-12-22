# UI Component & Shell Contract: Graphite Monochrome Workspace Shell

**Feature**: `005-graphite-workspace-shell` | **Jira**: [GL-61](https://the-three-devsketeers.atlassian.net/browse/GL-61) | **Date**: 2026-12-23

This contract defines the public component surface exposed by `frontendv2/src/features/workspace-shell/` for `src/app/layout.tsx`, `src/app/page.tsx`, and downstream feature story **`GL-69` (1.1b FE — Portfolio SSE Chat)**.

## 1. Module Public Exports (`@/features/workspace-shell`)

| Export | Kind | Responsibility |
| :--- | :--- | :--- |
| `WorkspaceShell` | Client Component | Responsive shell container combining collapsible desktop sidebar, mobile slide-out drawer, slim header bar, and main content slot (`children`). |
| `ThemeToggle` | Client Component | Sidebar footer toggle control switching Light and Dark Graphite Monochrome modes. |
| `useTheme` | Client Hook | Returns `{ theme, toggleTheme, setTheme }` synced with `document.documentElement` and safe `localStorage`. |
| `ThemeMode` | Type | `"light" \| "dark"` |

## 2. `WorkspaceShell` Props Contract

```ts
export interface WorkspaceShellProps {
  /** Content rendered inside the main workspace canvas (e.g., GL-69 chat view). */
  children: React.ReactNode;
  /** Optional header title/slot content displayed beside the mobile menu trigger. */
  headerContent?: React.ReactNode;
  /** Optional sidebar body slot placed between sidebar brand header and theme footer. */
  sidebarContent?: React.ReactNode;
}
```

## 3. DOM & Accessibility Contract (Used by `TC-1.1a-01` – `TC-1.1a-04`)

| Element / Control | Required Attribute / Behavior | Viewport |
| :--- | :--- | :--- |
| Desktop sidebar container | `data-testid="desktop-sidebar"`, `data-state="expanded" \| "collapsed"`, width `264px` (expanded) / `60px` (collapsed) | `≥768px` |
| Desktop sidebar collapse toggle | Accessible name (`"Collapse sidebar"` / `"Expand sidebar"`), `aria-expanded={!isDesktopCollapsed}`, visible focus ring | `≥768px` |
| Mobile menu trigger button | `aria-label="Open navigation menu"`, `aria-expanded={isMobileDrawerOpen}`, `aria-controls="mobile-nav-drawer"`, visible focus ring | `<768px` |
| Mobile slide-out drawer | `id="mobile-nav-drawer"`, `role="dialog"`, `aria-modal="true"`, `aria-label="Navigation menu"` | `<768px` |
| Mobile drawer backdrop | Clicking/tapping dismisses drawer (`data-testid="mobile-drawer-backdrop"`) | `<768px` |
| Mobile drawer close button | `aria-label="Close navigation menu"`, visible focus ring | `<768px` |
| Theme toggle button | Located in **sidebar footer**; accessible name (`"Switch to dark mode"` / `"Switch to light mode"`), `aria-pressed={theme === "dark"}`, icon-only when desktop sidebar is collapsed (`60px`), visible focus ring | All (inside drawer on `<768px`) |
| Main workspace slot | `<main>` landmark with `min-w-0 flex-1` to prevent horizontal overflow | All |

## 4. Storage Contract (`@/lib/theme`)

- `THEME_STORAGE_KEY = "roselle-theme"`
- `parseThemeMode(value: unknown): ThemeMode` — returns `"dark"` only when `value === "dark"`, otherwise `"light"`.
- `readStoredTheme(): ThemeMode` — safely reads `localStorage` inside `try/catch`; falls back to `"light"`.
- `writeStoredTheme(mode: ThemeMode): void` — safely writes `localStorage` inside `try/catch`; ignores storage errors without throwing.
- `getThemeInitScript(): string` — pure string for inline pre-paint `<script>` applying `.dark` when `localStorage.getItem("roselle-theme") === "dark"`.
