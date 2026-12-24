# Feature Specification: Send a Question and Stream a Reply

**Feature Branch**: `bot/GL-69-1-1b-fe-portfolio-send-a-question-and-st`

**Created**: 2026-12-24

**Status**: Ready

**Jira Key**: [GL-69](https://the-three-devsketeers.atlassian.net/browse/GL-69)

**Jira Reference**: GL-69 — 1.1b FE [Portfolio] Send a question and stream an SSE reply (Parent Epic: [GL-59](https://the-three-devsketeers.atlassian.net/browse/GL-59); extends the stream path from `specs/004-portfolio-sse-chat`, `specs/008-adaptive-ui-blocks-sse` and `specs/013-manage-saved-chats`)

## Clarifications

### Session 2026-12-24

- Q: Where do follow-up chips appear? → A: Directly under the latest reply, above the message box, as buttons in a group labelled "Suggested follow-up questions"; they wrap on mobile.
- Q: How does Copy behave? → A: Shows "Copied" or "Copy failed" for 2 seconds; a failure logs no console error. It also appears on a reply the visitor stopped partway, but not on a streaming or failed reply.
- Q: What does Enter do while a reply streams? → A: It is ignored and the typed text stays. After a send the message box clears and keeps focus.
- Q: Are follow-ups saved with the chat? → A: No. They live only in the open page and are cleared when a send starts, on new chat, thread switch, delete, clear history and error.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Ask and watch the reply stream (Priority: P1)

A visitor types a question, presses Enter and sees their message, then the assistant reply growing as it streams. When it finishes they can copy the whole reply.

**Independent Test**: Mock the chat endpoint with text chunks, send a question, confirm the user bubble, the streamed text and a working Copy button.

**Acceptance Scenarios**:

1. **Given** the workspace is open, **When** the visitor types "What AWS systems has Roselle built?" and presses Enter, **Then** the user message renders and text streams into an assistant reply, and the message box clears and keeps focus.
2. **Given** the reply is complete, **Then** a Copy button appears and copies the full reply, showing "Copied" (or "Copy failed") for 2 seconds.
3. **Given** the reply was stopped partway, **Then** Copy is also shown; it is not shown while streaming or on a failed reply.

### User Story 2 - Stop, guard and multi-line input (Priority: P1)

**Acceptance Scenarios**:

1. **Given** a reply is streaming, **When** the visitor clicks Stop, **Then** the request is aborted, partial text stays and the composer returns to idle with no error shown.
2. **Given** the box is empty or whitespace-only, **When** Enter is pressed, **Then** Send stays disabled and no request is sent.
3. **Given** the visitor presses Shift+Enter, **Then** a new line is inserted and nothing is sent.
4. **Given** a reply is streaming, **When** Enter is pressed, **Then** nothing happens and the typed text stays.
5. **Given** the box, **Then** it accepts at most 1000 characters.

### User Story 3 - Understand failures (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the endpoint returns HTTP 500, or the stream ends before `done`, **When** the visitor submits, **Then** an inline error appears in the assistant turn and the composer unlocks for retry.
2. **Given** a 429, **Then** the error is typed as a rate limit or daily cap according to the response body; any other non-2xx is a generic HTTP error; a failed connection is a network error.
3. **Given** a failed turn, **Then** it is not saved to recent chats.

### User Story 4 - Follow-up chips (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a reply includes follow-up prompts, **When** it completes, **Then** they appear as chips under the latest assistant turn and are hidden while a reply streams.
2. **When** the visitor clicks a chip, **Then** its text is sent under the active lens.

### Edge Cases

- Unknown frame types, and invalid blocks, are ignored.
- A stream that ends without `done` or `error` is a stream error.
- An aborted request is not an error and logs nothing to the console.
- The backend base URL is configurable; unset means same-origin.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The workspace MUST send the question, lens and last prior messages to the chat endpoint at `${NEXT_PUBLIC_API_BASE_URL}/api/chat` (trailing slashes stripped; unset = same origin) through one client function `streamChat`; nothing else calls the endpoint.
- **FR-002**: Streamed text, valid career blocks and follow-ups MUST be relayed as they arrive; unknown frames MUST be ignored.
- **FR-003**: Failures MUST be reported as a typed error (`rate_limited`, `daily_cap`, `http`, `network`, `stream`) with a user-readable message that never echoes server text.
- **FR-004**: An aborted request MUST call no handler and log nothing; exactly one of done or error ends a non-aborted call.
- **FR-005**: The composer MUST be a multi-line box limited to 1000 characters; Enter sends, Shift+Enter inserts a new line, Enter during streaming is ignored.
- **FR-006**: A Copy control MUST appear on finished and stopped replies only, with a 2-second "Copied"/"Copy failed" confirmation and no console error on failure.
- **FR-007**: Follow-up chips MUST render under the latest reply when not streaming, never be persisted, and be cleared per the clarification above.
- **FR-008**: Failed turns MUST stay unsaved; existing saved-chat, Stop and discard behaviour MUST be unchanged.

### Key Entities

- **ChatError**: kind, optional HTTP status, message.
- **Follow-ups**: up to four suggested prompts for the latest reply, held in page state only.

## Success Criteria _(mandatory)_

- **SC-001**: A visitor can ask a question and see the first streamed text without a page reload, and copy the finished reply in one click.
- **SC-002**: Every scenario above is covered by an automated test; unit, build and end-to-end suites pass.
- **SC-003**: No handled failure or abort writes to the browser console.

## Assumptions

- The backend contract from GL-60/GL-64/GL-73 (SSE frames, 429 bodies) is fixed.
- Rate-limit notices beyond the inline message belong to GL-68.
