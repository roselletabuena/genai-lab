# Feature Specification: Manage Saved Chats (New Chat, Delete, Clear History)

**Feature Branch**: `bot/GL-70-1-3b-fe-portfolio-manage-saved-chats-wit`

**Created**: 2026-12-24

**Status**: Ready

**Jira Key**: [GL-70](https://the-three-devsketeers.atlassian.net/browse/GL-70)

**Jira Reference**: GL-70 — 1.3b FE [Portfolio] Manage saved chats with Cmd+K, delete, and clear history (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59); builds on the GL-63 recent-chats store in `specs/007-persist-recent-chats`)

## Clarifications

### Session 2026-12-24

- Q: Does New Chat save the stream it interrupts? → A: Yes. New Chat, thread switch and Stop use "keep": the partial reply is saved to its own thread. Only delete and clear discard.
- Q: Does Clear history ask for confirmation? → A: No; it runs immediately.
- Q: What does Clear history remove? → A: Only the saved-chats entry; theme preference is untouched.
- Q: Does New Chat change the selected lens? → A: No; the lens is kept and the empty chat opens.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Start a new chat (Priority: P1)

A visitor with a thread open clicks **New chat** or presses Cmd+K / Ctrl+K (also while typing in the composer) and gets an empty chat. The previous thread stays in Recent chats.

**Independent Test**: Open a saved thread, press Ctrl+K in the composer, confirm the canvas is empty and the thread is still listed.

**Acceptance Scenarios**:

1. **Given** an active thread, **When** the visitor clicks New chat or presses Cmd/Ctrl+K, **Then** an empty chat opens and the previous thread stays in Recent chats.
2. **Given** the composer has focus, **When** the shortcut is pressed, **Then** the browser's default action is suppressed and the new chat opens.

### User Story 2 - Delete one thread (Priority: P1)

**Acceptance Scenarios**:

1. **Given** two saved threads, **When** the visitor deletes the first, **Then** only it disappears from the sidebar and from browser storage.
2. **Given** the deleted thread was active, **Then** the canvas resets to a new chat.

### User Story 3 - Clear all history (Priority: P2)

**Acceptance Scenarios**:

1. **Given** saved threads, **When** the visitor clicks Clear history, **Then** no confirmation is asked, every thread is removed from the sidebar and storage, and the empty state shows.
2. **Given** a stored theme preference, **When** history is cleared, **Then** the theme preference remains.

### User Story 4 - Delete or clear while a reply is streaming (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the active thread is streaming, **When** the visitor deletes it or clears history, **Then** the request is aborted and the thread does not reappear in the sidebar or storage.

### Edge Cases

- Deleting a thread that is not the one on screen leaves the canvas and any running stream untouched.
- Storage unavailable or throwing: in-memory state still updates; no error is shown.
- Clear history is hidden when no threads exist.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The sidebar MUST offer a New chat control, and Cmd/Ctrl+K MUST do the same, including while the composer has focus, suppressing the browser default.
- **FR-002**: New chat MUST leave the previous thread saved in Recent chats.
- **FR-003**: Each saved thread MUST have a delete control that removes only that thread from state and storage.
- **FR-004**: Deleting the on-screen thread MUST reset the canvas to a new chat.
- **FR-005**: A Clear history control MUST remove all threads immediately, without confirmation, and remove only the saved-chats storage entry.
- **FR-006**: New chat, delete and clear MUST abort any affected in-flight reply first.
- **FR-007**: A reply aborted by delete or clear MUST NOT be saved; New chat, thread switch and Stop MUST still save the partial reply.
- **FR-008**: The storage key (`roselle-chat-store`) and version (1) MUST NOT change.

### Key Entities

- **Saved thread**: a conversation listed in Recent chats (unchanged from GL-63).
- **Active request**: the single in-flight reply, tied to one thread and marked discarded when its thread is deleted or cleared.

## Success Criteria _(mandatory)_

- **SC-001**: A visitor can open a new chat in one action (click or shortcut) from any state.
- **SC-002**: After delete or clear, a reload shows no trace of the removed threads, even if a reply was streaming.
- **SC-003**: Every acceptance scenario is covered by an automated test.

## Assumptions

- The chat client is the existing workspace stream code; the GL-69 `streamChat` module is not yet present, so abort handling lives in the workspace.
- Follow-up chips (GL-69) do not exist yet and need no clearing here.
