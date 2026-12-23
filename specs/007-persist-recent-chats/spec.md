# Feature Specification: Automatic Browser Persistence & Recent Chats Restoration

**Feature Branch**: `feat/GL-63-persist-recent-chats`

**Created**: 2026-12-24

**Status**: Draft

**Jira Reference**: [GL-63](https://the-three-devsketeers.atlassian.net/browse/GL-63) — 1.3a FE [Portfolio] Persist and restore recent chats in localStorage (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59); Blocked by: [GL-69](https://the-three-devsketeers.atlassian.net/browse/GL-69); Blocks: [GL-70](https://the-three-devsketeers.atlassian.net/browse/GL-70))

**Input**: User description: "https://the-three-devsketeers.atlassian.net/jira/browse/GL-63"

## Clarifications

### Session 2026-12-24

- Q: When a visitor clicks a saved conversation in Recent chats, should the workspace also restore the exploration lens (Recruiter, Developer, or Client) that was last active in that conversation? → A: Save the last-used lens on each thread and restore it when selected from Recent chats (defaulting to `recruiter` if none was set).
- Q: When should a conversation turn be written to browser storage—only after a reply finishes (or is manually stopped with partial reply text), immediately when the visitor submits their question, or strictly when a reply finishes in full? → A: Save when an assistant reply completes, or when manually stopped after partial reply text has arrived; do not persist failed or zero-reply turns.
- Q: When a returning visitor reloads the browser and already has saved conversations, should the main chat canvas open on a fresh empty chat (with saved threads listed in Recent chats to click) or automatically reopen the most recent saved thread? → A: Open on a fresh empty chat canvas while listing saved conversations in Recent chats for one-click restoration.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Automatic Saving & One-Click Restoration of Recent Conversations (Priority: P1)

A portfolio visitor exploring `roselle.dev` asks a question and receives a reply without creating an account or signing in. Their conversation is automatically saved in their browser as soon as a turn completes and listed under **Recent chats** in the navigation sidebar. When the visitor closes or reloads the browser and returns later, **Recent chats** displays their saved conversations in order of most recent activity, and clicking any listed thread restores the full conversation into the chat canvas so they can read past replies or ask follow-up questions seamlessly.

**Why this priority**: Automatic persistence and restoration is the core user value of this story—allowing recruiters, hiring managers, engineers, and prospective clients to close a tab and pick up their evaluation right where they left off with zero sign-up friction.

**Independent Test**: Complete one question-and-answer turn in a fresh browser session, reload the page, verify the conversation appears under **Recent chats** in the sidebar, click that entry, and confirm all prior user and assistant messages render intact in the chat canvas and accept follow-up messages.

**Acceptance Scenarios**:

1. **Given** a visitor completes a conversation turn (user question and completed assistant reply), **When** the turn finishes, **Then** the conversation is automatically saved in browser storage and appears in the **Recent chats** list in the sidebar with a readable title derived from the opening question.
2. **Given** a visitor has at least one saved conversation and reloads the browser, **When** the workspace finishes loading, **Then** the workspace opens cleanly without requiring sign-in, lists the saved conversation under **Recent chats**, and clicking that conversation restores every saved message in chronological order into the chat canvas along with that thread's last-used exploration lens.
3. **Given** a visitor restores a saved conversation from **Recent chats** and submits a follow-up question, **When** the new reply completes, **Then** the existing thread is updated in place (rather than duplicated) and moves to the top of **Recent chats**.

---

### User Story 2 - Bounded Storage Cap & Clean Saved Conversation State (Priority: P1)

As a frequent returning visitor accumulates many separate conversations over time, the workspace automatically keeps the 20 most recently active conversations and prunes the oldest conversation whenever a 21st conversation is saved. Only durable conversation content is stored—temporary states such as whether a message was mid-reply or displaying a transient delivery error are stripped before saving so restored threads never reopen in a stuck loading or broken error state.

**Why this priority**: Enforcing a predictable 20-conversation ceiling prevents unbounded browser storage growth and quota failures, while stripping transient UI states guarantees every restored thread loads in a clean, stable, ready-to-continue condition.

**Independent Test**: Pre-populate browser storage with 20 saved conversations, complete a turn in a new 21st conversation, and confirm that exactly 20 conversations remain saved, the least-recently-updated conversation was removed, and no saved message or thread contains transient streaming or error flags.

**Acceptance Scenarios**:

1. **Given** 20 conversations are already saved in the browser, **When** the visitor completes a turn in a new 21st conversation, **Then** the oldest conversation (least recently updated) is automatically pruned so the saved total remains exactly 20.
2. **Given** a conversation contains temporary runtime indicators (such as an active streaming state or a transient turn error), **When** the conversation is persisted to browser storage, **Then** all transient indicators are omitted from the saved record and never reappear upon reload.

---

### User Story 3 - Bounded Recent Context Sent on Follow-Up Questions (Priority: P1)

When a visitor holds an extended multi-turn conversation (for example, 12 or more messages back and forth) and asks a new question, the full conversation remains visible in the chat canvas and saved in their browser, while only the 8 most recent prior messages are included as conversation history with the outgoing question.

**Why this priority**: Bounding outgoing conversation history to the latest 8 messages keeps follow-up responses fast, predictable, and within downstream service limits while still preserving the full visual transcript for the visitor in the browser.

**Independent Test**: Open or restore a conversation containing 12 completed messages, submit a 13th message, and verify all 13 messages (plus the new reply) display in the chat canvas while the outgoing conversation history attached to the request contains at most the 8 most recent prior messages in chronological order.

**Acceptance Scenarios**:

1. **Given** an active conversation has 12 completed messages, **When** the visitor submits a new question, **Then** the outgoing request includes at most the last 8 completed messages from that conversation as prior context, ordered oldest-to-newest.
2. **Given** an active conversation has fewer than 8 completed messages (for example, 4 messages), **When** the visitor submits a new question, **Then** all 4 completed prior messages are included as prior context.

---

### User Story 4 - Resilient Recovery from Corrupted or Outdated Browser Data (Priority: P2)

If a visitor's browser storage contains unreadable data, manually edited entries, or a saved structure from an incompatible version, the workspace detects the mismatch on startup, discards or resets the invalid stored payload cleanly, and loads an empty **Recent chats** list with zero crashes, blank screens, or unhandled errors.

**Why this priority**: Browser local storage sits outside server control and can be corrupted by extensions, manual inspection, or future schema evolutions. Graceful self-healing protects first impressions on `roselle.dev`.

**Independent Test**: Seed browser storage with malformed text (e.g., `"{bad"`) and separately with an unsupported version record (e.g., version `99`), load the workspace in each case, and confirm the app renders normally with 0 recent chats and zero uncaught errors.

**Acceptance Scenarios**:

1. **Given** browser storage contains malformed, unreadable text (such as `"{bad"`), **When** the workspace loads, **Then** the workspace recovers automatically with an empty **Recent chats** list and zero uncaught errors.
2. **Given** browser storage contains well-formed data marked with an unsupported format version (such as version `99`) or missing required conversation fields, **When** the workspace loads, **Then** the invalid data is rejected cleanly, **Recent chats** initializes empty, and subsequent new conversations save normally under the current format version.

---

### Edge Cases

- **Reloading mid-stream before a reply finishes**: If the visitor reloads or closes the tab while an assistant reply is still streaming, no `"in-progress"` streaming flag is persisted; if the thread already had earlier completed turns, those completed turns remain intact on reload, and if a partial assistant reply was stopped manually by the visitor, any saved partial text loads in an idle (non-streaming) state.
- **Failed turn with no assistant reply**: If a network or service error prevents an assistant reply from starting or producing any text, neither the unanswered user question nor the transient error banner is written to browser storage, and failed turns without reply text are excluded from the 8-message context window on retry or follow-up.
- **Browser storage unavailable or quota restricted**: If the visitor's browser blocks local storage access (such as strict privacy policies or full device storage), the workspace continues functioning normally in-memory for the current tab session without throwing unhandled errors or blocking chat submission.
- **Collapsed desktop sidebar & mobile drawer**: On desktop collapsed icon-rail view (`60px`), **Recent chats** text rows remain tucked away cleanly without overflowing the rail; on mobile (`<768px`), tapping a thread inside the slide-out navigation drawer restores the conversation and closes the drawer so the visitor sees their restored messages immediately.
- **Very long opening questions**: When generating a conversation title from a long first question, the title is trimmed and truncated cleanly with an ellipsis in **Recent chats** so sidebar items remain single-line and legible without horizontal overflow.
- **Conversation management controls out of scope**: Starting a new chat via keyboard shortcut (`Cmd/Ctrl+K`), deleting a single saved thread, and clearing all saved history belong to follow-up story `1.3b FE` (`GL-70`) and are excluded from this story.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The workspace MUST store saved conversations in browser local storage using an explicitly versioned data envelope so incompatible or outdated storage formats can be detected reliably on load.
- **FR-002**: Whenever an assistant reply completes—or is manually stopped by the visitor after non-empty partial reply text has arrived—the workspace MUST automatically create or update the active conversation thread in browser storage without requiring any manual save action or user account; failed or aborted turns with zero assistant reply text MUST NOT be persisted.
- **FR-003**: Each saved conversation MUST automatically receive a human-readable title derived from the visitor's first submitted message in that thread, trimmed of excess whitespace and truncated cleanly for sidebar display.
- **FR-004**: On workspace load, the system MUST validate the stored data envelope and every stored conversation and message against strict structural rules before hydrating state.
- **FR-005**: If stored browser data is missing, malformed, fails structural validation, or carries an unsupported format version, the system MUST recover gracefully to an empty conversation list with zero uncaught errors and allow subsequent conversations to overwrite the invalid storage cleanly.
- **FR-006**: If browser storage cannot be read or written (for example, due to browser privacy settings or storage quota restrictions), the workspace MUST degrade gracefully to in-memory session state without crashing or interrupting active chat interactions.
- **FR-007**: On page load or browser reload, the main chat canvas MUST open on a fresh empty chat state while the navigation sidebar displays saved conversations in a **Recent chats** list ordered from most recently updated to least recently updated (showing a subtle empty-state message when no saved conversations exist).
- **FR-008**: Each saved conversation MUST persist its last-used exploration lens (`recruiter`, `developer`, or `client`, defaulting to `recruiter`), and clicking a conversation in **Recent chats** MUST restore both that conversation's full saved message list into the chat canvas and its saved exploration lens as the active session lens (closing the mobile navigation drawer when selected on mobile viewports).
- **FR-009**: The system MUST cap stored conversations at a maximum of `20` threads; when saving a new thread would exceed `20`, the system MUST prune the oldest thread(s) based on last-updated timestamp so at most `20` threads remain stored.
- **FR-010**: Before persisting any conversation to browser storage, the system MUST strip all transient runtime properties (including active streaming indicators and temporary error states) so saved data contains only durable thread and message attributes.
- **FR-011**: When submitting a new message in an active conversation, the system MUST include at most the `8` most recent prior completed user/assistant messages from that thread as outgoing conversation history, ordered chronologically from oldest to newest, while keeping all earlier messages visible in the UI and saved in the thread.
- **FR-012**: Every selectable item in **Recent chats** MUST be keyboard accessible (`Tab`, `Enter`/`Space`), visually indicate which thread is currently active, and display clear focus indicators in both Light and Dark themes.
- **FR-013**: This feature MUST respect the explicit story boundary: explicit "New Chat" / `Cmd+K` shortcuts, single-thread deletion, and "Clear history" controls belong to `1.3b FE` (`GL-70`) and are out of scope for this specification.

### Key Entities

- **Saved ConversationStore (Versioned Envelope)**: The top-level browser-persisted record holding a numeric schema `version` and an ordered collection of up to `20` `Conversation Thread` records.
- **Conversation Thread**: A single multi-turn exploration session created by a visitor, containing a unique identifier, a display title derived from the opening question, creation and last-updated timestamps, the last-used exploration lens (`recruiter`, `developer`, or `client`), and an ordered list of durable `Chat Message` entries.
- **Chat Message**: A durable turn record within a thread containing a unique identifier, author role (`user` or `assistant`), non-empty message text, and creation timestamp—explicitly excluding transient runtime fields such as in-flight streaming status or temporary delivery error messages.

### Traceability Matrix (Jira Test Cases)

| Jira Test Case | Acceptance Scenario | Level | Description                                                                                                                                        |
| -------------- | ------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TC-1.3a-01`   | US1 / AC1–AC2       | E2E   | Complete 1 chat turn, reload page, and click the listed thread in **Recent chats** → thread is listed and full messages are restored on click.     |
| `TC-1.3a-02`   | US4 / AC1           | Unit  | Seed browser storage with malformed data (`"{bad"`) and load workspace → renders cleanly with 0 threads and zero uncaught console errors.          |
| `TC-1.3a-03`   | US2 / AC1–AC2       | Unit  | With 20 saved threads, create a 21st thread → stored count stays `20`, oldest thread is pruned, and no transient streaming/error fields are saved. |
| `TC-1.3a-04`   | US3 / AC1           | Unit  | Active thread has 12 messages; send a 13th message → outgoing conversation history contains at most `8` messages.                                  |

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of completed conversations are automatically listed in **Recent chats** and remain restorable with full message fidelity after a full browser reload, requiring zero account creation or manual save actions.
- **SC-002**: 100% of startups against corrupted, malformed, or unsupported-version browser storage data recover in under 1 second to a clean empty **Recent chats** state with zero uncaught runtime or console errors.
- **SC-003**: Across any sequence of 21 or more created conversations, the number of browser-persisted threads never exceeds `20`, and `0` persisted records contain transient streaming or error fields.
- **SC-004**: In 100% of follow-up questions sent from threads of any length (including 12+ messages), the outgoing prior-conversation context contains at most `8` messages while 100% of the thread's saved messages remain visible in the restored chat canvas.
- **SC-005**: All 4 Jira-traced verification scenarios (`TC-1.3a-01` through `TC-1.3a-04`) pass with zero regressions.

## Assumptions

- **Reload landing state**: Confirmed that on a fresh page load or browser reload, the main canvas opens on a fresh empty chat state (consistent with `GL-62`'s 3 inline lens cards) while **Recent chats** in the sidebar immediately lists all saved threads for one-click restoration.
- **Thread ordering and pruning rule**: Saved threads are ordered by `updatedAt` descending (most recent activity first). When a 21st thread is saved, the thread with the oldest `updatedAt` timestamp is pruned.
- **Automatic thread title generation**: Thread titles are generated automatically from the visitor's first message in that conversation (trimmed to a concise single-line preview, ~50 characters max with ellipsis if truncated), requiring no manual naming prompt.
- **Messages eligible for the 8-message outgoing context window**: Only completed turns with non-empty text (`user` and `assistant` roles) are included in the trailing 8-message context window; failed turns without content and the newly submitted question itself (which is sent as the current message) are not duplicated in prior history. If any prior message exceeds downstream per-turn length bounds (`1,000` characters per `GL-60`), its outgoing history copy is truncated to fit without altering the full message saved and displayed locally.
- **Upstream & downstream story boundaries**: Message submission and streaming reply rendering are provided by `GL-69` (`1.1b FE`); explicit thread lifecycle controls (`New Chat` / `Cmd+K`, single-thread delete, and `Clear history`) build directly on top of this store in `GL-70` (`1.3b FE`).
