# Feature Specification: Ask AI Starts a New Thread

**Feature Branch**: `bot/GL-70-1-3b-fe-portfolio-manage-saved-chats-wit`

**Created**: 2026-12-24

**Status**: Ready

**Jira Key**: [GL-70](https://the-three-devsketeers.atlassian.net/browse/GL-70)

**Jira Reference**: GL-70 — 1.3b FE [Portfolio] Manage saved chats with Cmd+K, delete, and clear history (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59); extends `specs/013-manage-saved-chats` and `specs/014-send-question-stream-reply`)

## Clarifications

### Session 2026-12-24

- Q: Does the prompt entry point save the stream it interrupts? → A: Yes. It uses the same "keep" abort as New chat: a partial reply is saved to its own thread.
- Q: Does it change the selected lens? → A: No; the prompt is sent under the active lens.
- Q: Does it reuse the open thread? → A: No; the prompt always opens a new thread, so earlier threads stay in Recent chats.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Ask AI opens a fresh chat (Priority: P1)

A visitor on the profile view clicks **Ask AI**. The app switches to the chat view and sends the career overview prompt in a new thread under the active lens.

**Independent Test**: Open a saved thread, go to the profile view, click Ask AI, confirm the chat shows only the overview prompt and its reply, and the earlier thread is still listed.

**Acceptance Scenarios**:

1. **Given** a thread is open, **When** the visitor clicks Ask AI, **Then** the chat view shows and the overview prompt is sent in a new thread; the earlier thread stays in Recent chats.
2. **Given** a reply is streaming, **When** the visitor clicks Ask AI, **Then** the stream is stopped, its partial reply is saved to its own thread, and the new thread starts.
3. **Given** the Developer lens is active, **When** the visitor clicks Ask AI, **Then** the prompt is sent under the Developer lens.

### Edge Cases

- Ask AI never appends to the open thread.
- A failed new turn is not saved (unchanged from GL-69).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Starting a thread from a fixed prompt MUST go through one workspace helper that selects the chat view and submits the prompt with `newThread: true` under the active lens.
- **FR-002**: Any stream it interrupts MUST be kept (saved), never discarded.
- **FR-003**: Existing New chat, Cmd+K, delete, clear history, Stop and failure behaviour MUST be unchanged.

### Key Entities

- **Thread**: a saved conversation in the existing ChatStore; no schema change.

## Success Criteria _(mandatory)_

- **SC-001**: Ask AI produces exactly one new thread per click and never edits an earlier one.
- **SC-002**: Unit, typecheck, build and end-to-end suites pass.

## Assumptions

- The ChatStore v1 shape and the stream contract from GL-69 are fixed.
