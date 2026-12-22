# Phase 1 Data Model: Graphite Monochrome Responsive Workspace Shell

**Feature**: `005-graphite-workspace-shell` | **Jira**: [GL-61](https://the-three-devsketeers.atlassian.net/browse/GL-61) | **Date**: 2026-12-23

This feature is purely client/UI-scoped with no backend database tables or API payloads. The data model captures the client state types, persisted storage shape, and design token contracts.

## 1. Entities

### `ThemeMode`
Represents the active Graphite Monochrome visual theme.

| Field / Value | Type | Description | Validation Rule |
| :--- | :--- | :--- | :--- |
| `"light"` | literal | Light Graphite Monochrome palette (default) | Exact string match |
| `"dark"` | literal | Dark Graphite Monochrome palette | Exact string match |

**Persistence**:
- Storage medium: Browser `window.localStorage`
- Key: `"roselle-theme"`
- Default / fallback when missing, unrecognized, or storage throws: `"light"`

### `WorkspaceShellState`
Transient client-side layout state for the responsive workspace shell (never persisted).

| Field | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `isDesktopCollapsed` | `boolean` | `false` | When `true` on `≥768px`, desktop sidebar renders at `60px`; when `false`, renders at `264px`. Resets to `false` on page reload. |
| `isMobileDrawerOpen` | `boolean` | `false` | When `true` on `<768px`, slide-out drawer and dimmed backdrop are rendered. Forced to `false` on viewport resize to `≥768px`. |

### `GraphiteTokens`
CSS custom property contract applied via `:root` (Light) and `.dark` (Dark) on `<html>`.

| Token | Light Mode (`:root`) | Dark Mode (`.dark`) | Purpose |
| :--- | :--- | :--- | :--- |
| `--bg-base` | `#FFFFFF` | `#09090B` | Main workspace canvas background |
| `--bg-surface` | `#FAFAFA` | `#111113` | Sidebar, drawer, and elevated surface background |
| `--fg-primary` | `#09090B` | `#FAFAFA` | Primary body and heading text |
| `--fg-muted` | `#71717A` | `#A1A1AA` | Secondary labels, captions, and subtle icons |
| `--border-subtle` | `#E4E4E7` | `#27272A` | Hairline dividers between sidebar, header, and main canvas |
| `--bg-hover` | `#F4F4F5` | `#18181B` | Interactive control hover background |
| `--ring-focus` | `#09090B` | `#FAFAFA` | High-contrast keyboard `:focus-visible` ring color |
| `--font-sans` | `var(--font-geist-sans)` | `var(--font-geist-sans)` | Primary UI typeface (`Geist`) |
| `--font-mono` | `var(--font-geist-mono)` | `var(--font-geist-mono)` | Monospace accents (`Geist Mono`) |

## 2. State Transitions

### Theme Toggle Transition
```text
"light" ──(toggle)──▶ "dark"  (updates <html class="dark"> + writes localStorage["roselle-theme"] = "dark")
"dark"  ──(toggle)──▶ "light" (removes <html class="dark"> + writes localStorage["roselle-theme"] = "light")
```
- If `localStorage.setItem` throws (e.g., restricted storage quota/privacy mode), React state and the DOM class still toggle cleanly for the active session.

### Desktop Sidebar Transition (`≥768px`)
```text
expanded (264px, isDesktopCollapsed = false) ──(collapse button)──▶ collapsed (60px, isDesktopCollapsed = true)
collapsed (60px, isDesktopCollapsed = true)  ──(expand button)────▶ expanded (264px, isDesktopCollapsed = false)
```

### Mobile Drawer Transition (`<768px`)
```text
closed (isMobileDrawerOpen = false) ──(tap header menu button)──────────▶ open (isMobileDrawerOpen = true)
open (isMobileDrawerOpen = true)    ──(tap backdrop / close / Escape)───▶ closed (isMobileDrawerOpen = false, focus returns to menu button)
open (isMobileDrawerOpen = true)    ──(viewport resized to ≥768px)──────▶ closed (isMobileDrawerOpen = false)
```
