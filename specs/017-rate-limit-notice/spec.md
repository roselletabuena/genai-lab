# Feature Specification: Friendly Rate-Limit Notice

**Feature Branch**: `bot/GL-68-1-6a-fe-portfolio-display-friendly-rate`

**Created**: 2026-12-24

**Status**: Ready

**Jira Key**: [GL-68](https://the-three-devsketeers.atlassian.net/browse/GL-68)

**Jira Reference**: GL-68 — 1.6a FE (Parent Epic: GL-59; Builds on: GL-69 chat client error kinds, GL-72 Projects view)

**Input**: Jira GL-68 — show a friendly notice when the chat is rate limited or at its daily cap.

## Clarifications

### Session 2026-12-24

- Q: Should the notice show a countdown from Retry-After? → A: No. Plain wording only; the client contract carries no retry value.
- Q: Does the notice survive a reload? → A: No. The error is transient and never stored; prior messages are stored as usual.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Understand a limit (Priority: P1)

A visitor whose message is refused for being too frequent or past the daily cap sees a plain-English notice instead of a generic error.

**Independent Test**: Mock the chat API to answer 429 and send a message.

**Acceptance Scenarios**:

1. **Given** the chat API answers 429, **When** the visitor sends a message, **Then** the assistant turn shows a limit notice naming Profile & Resume and Projects, not a generic error.
2. **Given** the 429 means the daily cap is reached, **Then** the notice says to come back tomorrow.

### User Story 2 - Keep the conversation (Priority: P1)

**Acceptance Scenarios**:

1. **Given** a thread with 4 messages, **When** a 429 notice renders, **Then** all prior messages stay intact and readable.

### User Story 3 - Keep exploring (Priority: P2)

**Acceptance Scenarios**:

1. **Given** the notice is shown, **When** the visitor presses Profile & Resume or Projects, **Then** that view opens.
2. **Given** the notice was shown, **When** the visitor opens another view or starts a new chat, **Then** the app stays responsive with no stuck loading indicator.

### Edge Cases

- Other failures (network, 5xx, dropped stream) keep the existing generic error text.
- A handled 429 writes nothing to the browser error console from app code.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: A `rate_limited` or `daily_cap` failure renders a limit notice in the failed assistant turn.
- **FR-002**: The notice mentions Profile & Resume and Projects and has a button for each that opens that view.
- **FR-003**: The `daily_cap` notice tells the visitor to come back tomorrow; the `rate_limited` notice asks them to wait and retry.
- **FR-004**: Prior messages in the thread are unchanged when the notice renders.
- **FR-005**: The turn is no longer marked streaming once the notice shows.
- **FR-006**: Handling the limit writes nothing to the console error log.

### Key Entities

- **Limit notice**: a transient assistant-turn state derived from a chat error of kind `rate_limited` or `daily_cap`; never persisted.

## Success Criteria _(mandatory)_

- **SC-001**: In an automated run, a mocked 429 always yields the notice and never the generic error text.
- **SC-002**: With 4 prior messages, all 4 remain visible after the notice.
- **SC-003**: After using a notice button, no streaming indicator remains.

## Assumptions

- The chat client already classifies 429 responses into the two kinds (GL-69).
