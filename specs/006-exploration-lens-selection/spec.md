# Feature Specification: Inline Exploration Lens Selection & Switching

**Feature Branch**: `feat/GL-62-exploration-lens-selection`

**Created**: 2026-12-23

**Status**: Draft

**Jira Reference**: [GL-62](https://the-three-devsketeers.atlassian.net/browse/GL-62) — 1.2 FE [Portfolio] Select an exploration lens inline and switch anytime (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59); Blocked by: [GL-69](https://the-three-devsketeers.atlassian.net/browse/GL-69); Blocks: [GL-65](https://the-three-devsketeers.atlassian.net/browse/GL-65), [GL-66](https://the-three-devsketeers.atlassian.net/browse/GL-66), [GL-72](https://the-three-devsketeers.atlassian.net/browse/GL-72))

**Input**: User description: "https://the-three-devsketeers.atlassian.net/browse/GL-62 — As a Recruiter, Developer, or Founder/Client, I want to pick my lens directly inside the chat canvas and switch it anytime from the sidebar, so that suggested prompts and responses match what I care about without blocking me behind a welcome gate."

## Clarifications

### Session 2026-12-23

- Q: When a visitor is viewing the 3 inline lens cards on an empty chat and selects a lens from the sidebar switcher, should the chat canvas immediately transition to that lens's 4 suggested prompts or stay on the 3 lens cards? → A: Immediately transition the empty canvas to that lens's 4 suggested prompts and the `Change lens` button.
- Q: Should a visitor's selected exploration lens persist across page reloads, or reset on each fresh visit so the 3 inline lens cards appear first? → A: Keep lens selection session-only; a full page reload resets to the 3 inline lens cards.
- Q: If a visitor types and submits a message in the composer before clicking any lens card or sidebar option, which lens should be sent by default? → A: Default to `recruiter` (`Recruiter`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Non-Blocking Inline Lens Selection in Empty Chat (Priority: P1)

A portfolio visitor opens an empty chat on `roselle.dev` and is greeted with three inline exploration lens cards directly inside the chat canvas—**Recruiter**, **Developer**, and **Founder / Client**. There is no blocking modal, full-screen gate, or mandatory onboarding step: the visitor can either click a lens card to explore tailored prompts or immediately use the sidebar and message composer to ask a question right away.

**Why this priority**: Non-blocking inline lens selection is the primary entry experience for visitors and ensures immediate engagement without introducing friction for users who already know what they want to ask.

**Independent Test**: Load a fresh empty chat session on `roselle.dev`. Verify all three inline lens cards (**Recruiter**, **Developer**, **Founder / Client**) are visible in the chat canvas while the sidebar controls and message composer remain immediately interactive and accept input.

**Acceptance Scenarios**:

1. **Given** a visitor opens a fresh session with an empty chat, **When** the workspace loads, **Then** exactly 3 inline lens cards (**Recruiter**, **Developer**, and **Founder / Client**) appear inside the chat canvas.
2. **Given** the 3 inline lens cards are displayed in the empty chat, **When** the visitor focuses and types in the message composer or interacts with sidebar controls without clicking a lens card, **Then** the composer and sidebar are immediately usable with no blocking overlay or welcome gate.

---

### User Story 2 - In-Place Step-Through to Tailored Suggested Prompts & Return (Priority: P1)

When a visitor clicks one of the three inline lens cards, the empty chat canvas transitions smoothly in-place (without opening a new page or modal) to display 4 suggested prompts tailored to that lens, along with a *"Change lens"* control so they can step back and pick a different lens at any time before starting a conversation.

**Why this priority**: Stepping into lens-specific suggested prompts gives visitors concrete, high-signal starting points aligned with their goals, while *"Change lens"* prevents dead-end choices.

**Independent Test**: Click **Founder / Client** from the 3 lens cards and verify 4 Founder/Client-specific suggested prompts and a *"Change lens"* button appear in-place. Click *"Change lens"* and verify the 3 inline lens cards reappear cleanly.

**Acceptance Scenarios**:

1. **Given** the 3 inline lens cards are visible in an empty chat, **When** the visitor clicks **Founder / Client**, **Then** the chat canvas transitions in-place to display 4 Founder/Client-specific suggested prompts and a *"Change lens"* button.
2. **Given** the 3 inline lens cards are visible in an empty chat, **When** the visitor clicks **Recruiter** or **Developer**, **Then** the chat canvas transitions in-place to display 4 suggested prompts tailored to that chosen lens and a *"Change lens"* button.
3. **Given** a visitor is viewing suggested prompts on an empty chat, **When** they click *"Change lens"*, **Then** the canvas returns cleanly to displaying the 3 inline lens cards.

---

### User Story 3 - One-Click Suggested Prompt Submission (Priority: P1)

When a visitor sees the 4 suggested prompts for their chosen lens, clicking any prompt card immediately submits that exact prompt text as a chat message under the active lens (e.g., `client` for **Founder / Client**, `developer` for **Developer**, `recruiter` for **Recruiter**), transitioning from the empty canvas into an active conversation with a streaming reply.

**Why this priority**: Converting prompt selection directly into a submitted conversation turn completes the core guided exploration flow and eliminates unnecessary copy-paste or extra confirmation clicks.

**Independent Test**: Select **Developer** so the 4 Developer suggested prompts are visible, click the first prompt card, and verify the exact prompt text is submitted immediately with the `developer` lens context.

**Acceptance Scenarios**:

1. **Given** the **Developer** suggested prompts are visible, **When** the visitor clicks the first suggested prompt card, **Then** that exact prompt text is submitted immediately as the visitor's message with the active lens identifier `"developer"`.
2. **Given** the **Founder / Client** suggested prompts are visible, **When** the visitor clicks any suggested prompt card, **Then** that exact prompt text is submitted immediately with the active lens identifier `"client"`.
3. **Given** the **Recruiter** suggested prompts are visible, **When** the visitor clicks any suggested prompt card, **Then** that exact prompt text is submitted immediately with the active lens identifier `"recruiter"`.

---

### User Story 4 - Anytime Lens Switching from the Sidebar Without Losing History (Priority: P2)

At any point during an active conversation—or even before sending a message—a visitor can switch their active lens (**Recruiter**, **Developer**, or **Client**) from the sidebar switcher. Switching mid-conversation preserves every existing message in the current thread and applies the newly selected lens to all subsequent messages sent from the composer.

**Why this priority**: Visitors frequently wear multiple hats (for example, a recruiter forwarding a link to an engineering manager, or a technical founder switching from business impact to architecture details). Preserving thread history keeps exploration continuous and frustration-free.

**Independent Test**: Start a conversation with 2 messages under `recruiter`, switch the sidebar lens switcher to **Developer**, and send `"Show me code"`. Verify both prior messages remain intact in the thread and the new outgoing message carries the `developer` lens identifier.

**Acceptance Scenarios**:

1. **Given** an active conversation contains 2 messages sent under the `recruiter` lens, **When** the visitor switches the sidebar lens selector to **Developer** and sends `"Show me code"`, **Then** the existing 2 messages remain intact and visible in the conversation and the new message is sent with the `developer` lens identifier.
2. **Given** the visitor selects a lens via the inline chat card (**Founder / Client**), **When** the canvas transitions to the suggested prompts step, **Then** the sidebar lens switcher reflects the same active lens (**Client**).
3. **Given** the visitor is on an empty chat (either viewing the 3 inline lens cards or viewing suggested prompts for one lens), **When** they pick a lens in the sidebar switcher, **Then** the canvas immediately transitions to (or updates to) that lens's 4 tailored suggested prompts and the *"Change lens"* button.

---

### Edge Cases

- **Submitting from the composer before picking any lens**: If a visitor types and sends a message immediately on an empty chat without clicking any inline lens card, the message must still submit cleanly using a sensible default lens (`recruiter`) rather than blocking or showing an error.
- **Label mapping consistency between canvas and sidebar**: The inline canvas card displays **Founder / Client**, while the compact sidebar switcher displays **Client**; both represent the same underlying lens identifier (`"client"`).
- **Rapid lens toggling on an empty chat**: Clicking between lens cards, *"Change lens"*, and the sidebar switcher rapidly must never leave stale prompts from a previously selected lens or duplicate prompt cards on screen.
- **Double-clicking a suggested prompt**: Clicking a suggested prompt card while submission is already starting must not submit duplicate identical messages into the conversation.
- **Switching lens while a reply is actively streaming**: Switching the sidebar lens updates the selected lens for *subsequent* messages without corrupting, cancelling, or rewriting the in-flight message history.
- **Compact sidebar & mobile drawer usability**: The sidebar lens switcher must remain accessible and legible across desktop expanded view, desktop collapsed icon mode (with accessible names/tooltips or popover), and the mobile slide-out drawer without horizontal overflow.
- **Keyboard accessibility**: All 3 inline lens cards, 4 suggested prompt cards, the *"Change lens"* button, and the sidebar lens switcher options must be reachable via keyboard navigation, activatable with `Enter`/`Space`, and display clear visible focus rings in both Light and Dark themes.
- **Live AI persona prompts out of scope**: Responses currently come from the streaming chat backend endpoint (`1.1 BE` / `GL-60`); tailoring real LLM system prompts per persona belongs to `1.6 BE` and is out of scope for this story.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When a chat thread is empty, the workspace MUST display 3 inline exploration lens cards directly inside the chat canvas: **Recruiter**, **Developer**, and **Founder / Client**.
- **FR-002**: The inline lens cards MUST be non-blocking; the sidebar navigation and message composer MUST remain immediately visible and usable without requiring the visitor to select a lens first.
- **FR-003**: Selecting an inline lens card (**Recruiter**, **Developer**, or **Founder / Client**) MUST transition the empty chat canvas in-place to show exactly 4 suggested prompts tailored to that lens plus a *"Change lens"* action button.
- **FR-004**: Clicking the *"Change lens"* button on the empty chat prompts step MUST return the canvas cleanly to the 3 inline lens cards without clearing any unrelated workspace state or triggering a page reload.
- **FR-005**: Each lens MUST map consistently between its inline display label, compact sidebar switcher label, and outgoing lens identifier:
  - **Recruiter** ↔ Sidebar: `Recruiter` ↔ Identifier: `"recruiter"`
  - **Developer** ↔ Sidebar: `Developer` ↔ Identifier: `"developer"`
  - **Founder / Client** ↔ Sidebar: `Client` ↔ Identifier: `"client"`
- **FR-006**: Clicking any suggested prompt card MUST immediately submit that prompt's exact text to the chat conversation with the currently active lens identifier (matching `POST /api/chat` contract field `persona`).
- **FR-007**: Submitting a suggested prompt MUST guard against accidental double-submission so only one user message and one request are emitted per click.
- **FR-008**: The workspace sidebar MUST provide a persistent lens switcher allowing visitors to switch between **Recruiter**, **Developer**, and **Client** at any time during their visit. The active lens state MUST be session-only (not persisted across full page reloads) so each fresh load starts cleanly on the 3 inline lens cards.
- **FR-009**: The active lens state MUST stay synchronized between the inline canvas step-through and the sidebar switcher; selecting a lens in one immediately updates the other.
- **FR-010**: Switching the active lens in the sidebar during an active conversation MUST preserve all prior messages in the current thread intact and apply the new lens identifier to subsequent outgoing messages.
- **FR-011**: Selecting a lens in the sidebar while on an empty chat (whether viewing the 3 inline lens cards or already viewing suggested prompts) MUST immediately transition the canvas to display that lens's 4 suggested prompts and the *"Change lens"* button.
- **FR-012**: If a visitor sends a free-text message from the composer before explicitly choosing a lens, the message MUST submit using the default lens (`"recruiter"`) without blocking the visitor.
- **FR-013**: All lens cards, suggested prompt cards, the *"Change lens"* control, and sidebar lens switcher controls MUST support full keyboard navigation, accessible labels, and visible focus indicators across both Light and Dark themes.
- **FR-014**: The feature MUST respect the out-of-scope boundary: live LangGraph persona system prompts (`1.6 BE`) are excluded from this story; the frontend sends the selected `persona` value to the existing streaming chat endpoint.

### Key Entities

- **Exploration Lens**: A visitor viewpoint used to tailor suggested prompts and outgoing chat context. Supported lenses:
  - `recruiter` — display name **Recruiter**, sidebar label `Recruiter`
  - `developer` — display name **Developer**, sidebar label `Developer`
  - `client` — display name **Founder / Client**, sidebar label `Client`
- **Suggested Prompt**: A concise, single-click starter question associated with a specific exploration lens (4 prompts per lens). Clicking submits the exact prompt text with its lens identifier.
- **Lens Selection State**: The current active lens identifier (`"recruiter"`, `"developer"`, or `"client"`) and the empty-canvas step state (`selecting-lens` showing the 3 lens cards, or `viewing-prompts` showing the 4 suggested prompts and *"Change lens"* button).

### Traceability Matrix (Jira Test Cases)

| Jira Test Case | Acceptance Scenario | Level | Description |
| --- | --- | --- | --- |
| `TC-1.2FE-01` | US1 / AC1 | E2E | Fresh session, empty chat shows 3 cards (`Recruiter`, `Developer`, `Founder / Client`); composer accepts input immediately. |
| `TC-1.2FE-02` | US2 / AC1 | Integration | Clicking `Founder / Client` renders 4 Founder/Client prompts and `Change lens` button in-place. |
| `TC-1.2FE-03` | US3 / AC1 | Integration | Clicking first `Developer` suggested prompt sends `POST /api/chat` with `persona: "developer"` and exact prompt text. |
| `TC-1.2FE-04` | US4 / AC1 | Integration | Thread with 2 messages (`recruiter`), switch sidebar lens to `Developer`, send `"Show me code"` → prior 2 messages preserved; new request includes `persona: "developer"`. |
| `TC-1.2FE-05` | US2 / AC3 | Unit | Empty chat on prompts step; click `Change lens` → canvas returns to the 3 inline lens cards. |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of first-time visitors on an empty chat can either select a lens card or start typing in the message composer immediately upon page load with zero blocking gates or modal dismissals required.
- **SC-002**: Transitioning between the 3 inline lens cards and the 4 suggested prompts (and back via *"Change lens"*) occurs instantaneously in-place with zero page reloads and zero layout shifts.
- **SC-003**: Clicking any suggested prompt card submits the exact prompt text with the matching lens identifier in 1 click (100% accuracy across all 12 prompts—4 per lens).
- **SC-004**: Switching the lens mid-conversation retains 100% of existing messages in the thread and applies the newly selected lens to 100% of subsequent messages sent in that conversation.
- **SC-005**: All 5 Jira-traced test cases (`TC-1.2FE-01` through `TC-1.2FE-05`) pass cleanly with zero regressions.

## Assumptions

- **Default lens before explicit selection**: Confirmed as `"recruiter"` (`Recruiter`) when a visitor submits a message via the composer before clicking any inline lens card or sidebar switcher option, matching the chat backend contract (`recruiter` | `developer` | `client`).
- **Session scope of active lens**: The active lens selection is strictly session-only in client state and is not persisted across full page reloads; each reload starts cleanly at the 3 inline lens cards. Cross-reload persistence, if desired later, belongs with chat history persistence (`1.3a FE`).
- **Prompt copy**: Exact wording of the 12 suggested prompts (4 per lens) is curated portfolio copy grounded in Roselle's engineering background and may be refined during implementation or design review without altering behavior or acceptance criteria.
- **Dependency on `GL-69` (1.1b FE)**: Message submission and SSE streaming reply handling are delivered by `GL-69`; this story builds the lens selection canvas, prompt cards, and sidebar lens switcher on top of that chat submission flow.
- **Dependency on `GL-60` (1.1 BE)**: The backend `POST /api/chat` contract accepts `persona` in `{"recruiter", "developer", "client"}` and returns deterministic persona-specific stub streams until `1.6 BE` lands live LangGraph persona prompts.
- **Downstream consumers**: This story unblocks `GL-65` (1.4a FE Adaptive UI blocks), `GL-66` (1.5a FE Profile & Resume), and `GL-72` (1.5b FE Projects contextual chat).
