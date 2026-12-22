# Feature Specification: Graphite Monochrome Responsive Workspace Shell

**Feature Branch**: `005-graphite-workspace-shell`

**Created**: 2026-12-23

**Status**: Draft

**Jira Reference**: [GL-61](https://the-three-devsketeers.atlassian.net/browse/GL-61) — 1.1a FE [Portfolio] Build Graphite Monochrome responsive workspace shell (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59); Blocks: [GL-69](https://the-three-devsketeers.atlassian.net/browse/GL-69))

**Input**: User description: "https://the-three-devsketeers.atlassian.net/browse/GL-61 — As a portfolio visitor, I want a responsive Graphite Monochrome workspace shell with Light and Dark mode, so that the app feels refined and legible on both desktop and mobile."

## Clarifications

### Session 2026-12-23

- Q: When a visitor opens the workspace for the first time with no saved theme preference, should it always start in Light mode or match their device's light/dark setting? → A: Always default to Light mode until the visitor toggles the theme.
- Q: Where should the Light/Dark theme toggle button be placed in the workspace shell? → A: In the sidebar footer (on mobile, visible only when the drawer is open; on desktop, shown as an icon when collapsed).
- Q: Should the desktop sidebar remember whether the visitor collapsed or expanded it after reloading the page? → A: Always start expanded (`264px`) on page load (no persistence for sidebar width).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Collapsible Desktop Navigation Sidebar (Priority: P1)

A portfolio visitor opens `roselle.dev` on a desktop or tablet viewport (`≥768px`) and sees a refined Graphite Monochrome workspace shell with a persistent left navigation sidebar and a top header over the main workspace area. The visitor can toggle the sidebar between its full expanded width (`264px`) and a compact icon-only rail (`60px`) so they can maximize reading space when desired and easily bring labels back.

**Why this priority**: The workspace shell is the structural foundation required before any interactive chat, persona lens, or history feature can be hosted inside `roselle.dev`. It directly unblocks follow-up story `GL-69` (1.1b FE).

**Independent Test**: Open the workspace at a `1280px` desktop viewport and click the sidebar collapse toggle twice. Verify the sidebar smoothly transitions to the `60px` icon rail and expands cleanly back to `264px` without clipping icons or shifting controls unpredictably.

**Acceptance Scenarios**:

1. **Given** a visitor opens `roselle.dev` on a desktop viewport (`≥768px`), **When** the page finishes loading, **Then** the workspace shell renders the navigation sidebar in its expanded state (`264px` wide) alongside the header and main workspace canvas.
2. **Given** the desktop sidebar is expanded (`264px`), **When** the visitor clicks the sidebar collapse toggle, **Then** the sidebar smoothly transitions to compact icon mode (`60px` wide) with all icon controls remaining visible, aligned, and accessible.
3. **Given** the desktop sidebar is collapsed (`60px`), **When** the visitor clicks the sidebar collapse toggle again, **Then** the sidebar smoothly expands back to `264px` wide and restores all text labels without layout overflow or text wrapping glitches.

---

### User Story 2 - Mobile Slide-Out Navigation Drawer (Priority: P1)

A portfolio visitor opens `roselle.dev` on a mobile viewport (`<768px`). The sidebar is hidden off-canvas by default so the main workspace fills the full width without horizontal scrolling. When the visitor taps the menu button in the header, the navigation sidebar slides in as an overlay drawer backed by a dimmed backdrop. The visitor can dismiss the drawer by tapping either the backdrop or the drawer's explicit close button.

**Why this priority**: Portfolio visitors frequently arrive from mobile links (e.g., LinkedIn, GitHub, resumes). Without a responsive drawer, the shell is unusable or overflows horizontally on narrow screens.

**Independent Test**: Open the workspace at a `390px` mobile viewport. Verify there is no horizontal overflow, tap the menu icon to open the drawer, verify both close button and backdrop are present, and tap the backdrop (and repeat with the close button) to confirm the drawer dismisses cleanly.

**Acceptance Scenarios**:

1. **Given** a visitor opens `roselle.dev` on a mobile viewport (`<768px`), **When** the workspace loads, **Then** the sidebar is hidden by default, a menu icon button is visible in the header, and the page exhibits zero horizontal overflow.
2. **Given** the mobile drawer is closed, **When** the visitor taps the menu icon, **Then** the sidebar slides in as a modal-like overlay drawer with a visible backdrop and an explicit close button.
3. **Given** the mobile drawer is open, **When** the visitor taps the backdrop or the close button, **Then** the drawer smoothly slides out and disappears, returning focus and interaction to the main workspace.

---

### User Story 3 - Light & Dark Graphite Monochrome Theme Toggle (Priority: P2)

A portfolio visitor can switch the workspace between Light and Dark Graphite Monochrome color themes using a visible theme toggle control. The updated surface, border, and foreground colors apply immediately across the entire shell, and the visitor's chosen theme is remembered across page reloads so they do not have to re-select it on subsequent visits.

**Why this priority**: Theme support is a core part of the Graphite Monochrome design identity and directly improves visual comfort and legibility in varied lighting environments.

**Independent Test**: With Light mode active, click the theme toggle to switch to Dark mode, confirm surface and text colors update immediately to the Dark palette (`#09090B` base, `#111113` elevated/sidebar surface, `#FAFAFA` primary foreground), then reload the page and confirm Dark mode remains active.

**Acceptance Scenarios**:

1. **Given** the workspace is open in Light mode (`#FFFFFF` base, `#FAFAFA` sidebar/surface, `#09090B` primary foreground), **When** the visitor activates the theme toggle button, **Then** Dark Graphite Monochrome tokens (`#09090B` base, `#111113` sidebar/surface, `#FAFAFA` primary foreground) apply immediately across the sidebar, header, and main workspace canvas.
2. **Given** the visitor has switched to Dark mode (or Light mode), **When** they reload the page, **Then** the previously selected theme persists automatically from browser storage.
3. **Given** the visitor loads the workspace for the first time with no saved theme preference, **When** the page renders, **Then** Light mode is applied by default with consistent Graphite Monochrome typography (`Geist` for UI text and `Geist Mono` for monospaced accents).

---

### User Story 4 - Keyboard Navigation & Visible Focus Accessibility (Priority: P2)

A keyboard-only visitor navigates through the header and sidebar controls using standard keyboard keys (`Tab`, `Shift+Tab`, `Enter`/`Space`, and `Escape` on the mobile drawer). Every interactive control displays a clear, high-contrast visible focus ring in both Light and Dark themes so the visitor always knows which element is active.

**Why this priority**: Accessible keyboard navigation ensures usability for power users and visitors relying on assistive technologies, and is explicitly required by `GL-61` AC4.

**Independent Test**: Open the workspace on a `1280px` desktop viewport and press `Tab` repeatedly through all sidebar and header buttons in both Light and Dark themes. Confirm every interactive control receives focus in a logical order and displays a clearly visible focus ring.

**Acceptance Scenarios**:

1. **Given** a keyboard-only visitor navigates the sidebar and header controls on desktop, **When** they press `Tab`, **Then** every interactive control (sidebar collapse toggle, menu/close buttons, navigation triggers, and theme toggle) receives focus in logical reading order and displays a clearly visible focus ring.
2. **Given** the theme is switched between Light and Dark modes, **When** a visitor tabs through interactive controls, **Then** focus rings maintain clear visual contrast against the active theme surface.
3. **Given** the mobile drawer is open, **When** the visitor presses the `Escape` key, **Then** the drawer closes and returns keyboard focus to the menu trigger button.

---

### Edge Cases

- **Viewport resizing across the `768px` breakpoint**: When a user opens the mobile drawer below `768px` and resizes the browser window to `≥768px`, the overlay backdrop must disappear and the layout must settle cleanly into the desktop sidebar state without leaving the page scroll-locked.
- **Unavailable or restricted browser storage**: If the browser blocks or throws errors when reading or writing saved theme preferences, the theme toggle must still switch themes for the current session without crashing or leaving the UI unresponsive.
- **Compact rail accessibility**: When the desktop sidebar is collapsed to `60px`, icon-only controls must retain accessible names (and optional tooltips/labels on hover or focus) so screen-reader and keyboard users can identify each button's purpose.
- **Reduced motion preference**: Visitors with system-level reduced-motion preferences enabled should still experience crisp, non-disruptive state transitions for the sidebar collapse and mobile drawer slide.
- **First-visit theme load**: Reloading the page with a saved Dark theme should avoid jarring mismatches between the theme toggle state and the rendered colors.
- **No horizontal overflow**: Neither expanded (`264px`), collapsed (`60px`), nor mobile (`390px`) states may cause unintended horizontal scrollbars on the document body.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST render a responsive workspace shell composed of a persistent navigation sidebar area, a header bar, and a primary main workspace content slot ready to host future feature views (such as the portfolio chat experience in `GL-69`).
- **FR-002**: System MUST apply the Graphite Monochrome design palette for both Light mode (base `#FFFFFF`, elevated/sidebar surface `#FAFAFA`, primary foreground `#09090B`) and Dark mode (base `#09090B`, elevated/sidebar surface `#111113`, primary foreground `#FAFAFA`), with proportional muted foregrounds and hairline borders appropriate to each theme.
- **FR-003**: System MUST apply `Geist` as the primary interface typeface and `Geist Mono` as the monospace typeface for technical labels and accents.
- **FR-004**: On viewports `≥768px`, the workspace MUST start with the sidebar expanded (`264px`) on page load (width state is transient and not persisted) and display a collapsible sidebar toggle that smoothly transitions the sidebar between expanded mode (`264px`) and compact icon rail mode (`60px`).
- **FR-005**: On viewports `<768px`, the workspace MUST hide the sidebar off-canvas by default, present a menu trigger button in the header, and open the sidebar as a slide-out drawer with a dimmed backdrop and an explicit close button.
- **FR-006**: On mobile viewports (`<768px`), tapping the dimmed backdrop, tapping the close button, or pressing `Escape` MUST dismiss the slide-out drawer cleanly with no leftover scroll lock or horizontal overflow.
- **FR-007**: System MUST provide a theme toggle control in the sidebar footer (visible as a compact icon button when the desktop sidebar is collapsed to `60px`, and accessible inside the slide-out drawer on mobile `<768px`) that immediately switches all Graphite Monochrome tokens between Light and Dark modes without requiring a page reload.
- **FR-008**: System MUST persist the visitor's selected theme preference in browser `localStorage` and restore it on subsequent page loads.
- **FR-009**: If browser `localStorage` is empty or inaccessible, the system MUST fall back cleanly to Light mode without runtime errors and continue allowing in-session theme toggling.
- **FR-010**: Every interactive element in the sidebar and header MUST be reachable via `Tab` navigation, expose a descriptive accessible name (even when the sidebar is collapsed to `60px`), and display a high-contrast visible focus ring in both Light and Dark themes.
- **FR-011**: System MUST prevent horizontal document overflow across standard desktop (`1280px`) and mobile (`390px`) viewports in all sidebar and drawer states.
- **FR-012**: System MUST exclude out-of-scope features from this milestone: chat composer and SSE streaming (`1.1b FE` / `GL-69`), persona lenses (`1.2 FE`), and local chat history persistence (`1.3a FE`).

### Key Entities

- **Workspace Shell State**: Represents the transient layout state of the shell, including whether the desktop sidebar is expanded (`264px`) or collapsed (`60px`), and whether the mobile overlay drawer is open or closed.
- **Theme Preference**: Represents the visitor's active Graphite Monochrome mode (`light` or `dark`), persisted across sessions via browser storage (`localStorage`) with safe fallback when unavailable.
- **Design Token Set**: The paired Light and Dark Graphite Monochrome color and typography values (base background, elevated/sidebar surface, foreground text, muted accents, borders, and `Geist` / `Geist Mono` font pairings).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a `1280px` desktop viewport, toggling the sidebar smoothly switches between `264px` (expanded) and `60px` (compact icon rail) and back within `300ms` with zero clipped icons or layout shifts (`TC-1.1a-01`).
- **SC-002**: On a `390px` mobile viewport, opening and dismissing the slide-out drawer via either the backdrop or the close button completes cleanly with `0px` of horizontal document overflow (`TC-1.1a-02`).
- **SC-003**: Toggling from Light mode to Dark mode applies the Dark Graphite Monochrome surface color (`#09090B`) immediately and preserves it across a full browser reload in 100% of repeat checks (`TC-1.1a-03`).
- **SC-004**: 100% of interactive controls inside the sidebar and header are keyboard-reachable via `Tab` and display a clearly visible focus ring in both Light and Dark themes (`TC-1.1a-04`).
- **SC-005**: Automated verification passes all quality gates cleanly (zero type errors, clean formatting, zero lint errors, and passing tests covering AC1–AC4).

## Assumptions

- **Target Application**: This feature targets the greenfield portfolio frontend workspace (`roselle.dev`, scoped to the new portfolio frontend directory rather than the legacy frontend).
- **Default Theme**: When no saved theme preference exists in `localStorage`, Light mode (`#FFFFFF` / `#FAFAFA` / `#09090B`) is used as the initial default theme (consistent with `TC-1.1a-03` starting from "Light mode active").
- **Sidebar Persistence**: The Jira story requires theme persistence in `localStorage` (`AC3`), while desktop sidebar expanded/collapsed state is assumed to default to expanded (`264px`) on load with no mandatory persistence requirement for v1.
- **Placeholder Shell Content**: Because the chat composer, persona lenses, and chat history are explicitly out of scope (`1.1b FE`, `1.2 FE`, `1.3a FE`), the main workspace area and sidebar may display minimal, clean Graphite Monochrome placeholder structure or empty-state framing ready for `GL-69` to plug into.
- **Breakpoint Alignment**: The desktop/mobile transition breakpoint is fixed at `768px` (`≥768px` desktop collapsible sidebar; `<768px` mobile slide-out drawer), matching `AC1` and `AC2`.
