# Quickstart Validation Guide: Graphite Monochrome Responsive Workspace Shell

**Feature**: `005-graphite-workspace-shell` | **Jira**: [GL-61](https://the-three-devsketeers.atlassian.net/browse/GL-61) | **Date**: 2026-12-23

## Prerequisites

- Node.js 20+
- Dependencies installed in `frontendv2/` (`npm install --no-workspaces`)
- Playwright browser binaries installed (for E2E verification of `TC-1.1a-01` – `TC-1.1a-04`)

## 1. Local Development Server

```bash
cd frontendv2
npm run dev
```

Open `http://localhost:3000` in a browser.

## 2. Typecheck & Production Build

```bash
cd frontendv2
npm run typecheck
npm run build
```

Expected: both exit `0` with zero TypeScript or Next.js build errors.

## 3. Unit Tests (Theme Storage Helper)

```bash
cd frontendv2
npm test
```

Expected: tests verifying `parseThemeMode`, `readStoredTheme` fallback to `"light"`, and `writeStoredTheme` error resilience all pass.

## 4. Validation Scenarios (Manual / Playwright E2E)

| Test Case | Viewport | Steps | Expected Outcome |
| :--- | :--- | :--- | :--- |
| **TC-1.1a-01** (AC1) | Desktop `1280×800` | Load page → click sidebar collapse toggle → click again | Sidebar transitions smoothly from `264px` → `60px` (compact icon rail, footer theme toggle remains accessible) → `264px`. Zero clipped icons or layout shifts. |
| **TC-1.1a-02** (AC2) | Mobile `390×844` | Load page → verify no horizontal scroll → tap menu icon → tap backdrop → reopen and tap close button | Drawer slides in with backdrop and close button; dismisses cleanly on backdrop click, close button, and `Escape`. `document.documentElement.scrollWidth <= window.innerWidth` in all states. |
| **TC-1.1a-03** (AC3) | Desktop `1280×800` | Clear `localStorage` → reload (Light mode `#FFFFFF`) → click theme toggle in sidebar footer → reload | Base background updates immediately to `#09090B` (surface `#111113`, text `#FAFAFA`) and remains Dark after reload. |
| **TC-1.1a-04** (AC4) | Desktop `1280×800` | Press `Tab` repeatedly through sidebar and header buttons in both Light and Dark themes | Every interactive control receives focus in logical order and displays a high-contrast visible focus ring. |

## 5. Edge Case Checks

- **Resize across `768px`**: Open mobile drawer at `390px`, resize window to `1024px`. Verify backdrop disappears and desktop sidebar renders cleanly with no scroll lock.
- **Storage error fallback**: Simulate `localStorage` throwing `SecurityError`; verify page loads in Light mode and theme toggle still switches colors for the current session.
- **Default Light theme**: Clear `localStorage` even with OS dark mode enabled; verify workspace still starts in Light mode (`#FFFFFF`).
