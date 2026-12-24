# Feature Specification: Technical Adaptive Blocks in Portfolio Chat

**Feature Branch**: `bot/GL-71-1-4b-fe-portfolio-render-technical-and-a`

**Created**: 2026-12-24

**Status**: Ready

**Jira Key**: [GL-71](https://the-three-devsketeers.atlassian.net/browse/GL-71)

**Jira Reference**: GL-71 — 1.4b FE (Parent Epic: GL-59; Builds on: GL-65 career blocks, GL-69 streaming; Blocks: GL-72)

**Input**: Jira GL-71 plus the owner decisions of 2026-12-24.

## Clarifications

### Session 2026-12-24

- Q: How is the architecture diagram laid out? → A: Nodes go left to right in the order given, with arrows between them, and scroll sideways when they do not fit. An empty list of flow steps is hidden.
- Q: What happens when copying fails? → A: The button shows "Copy failed" for 2 seconds, with no other fallback.
- Q: Are code snippets highlighted? → A: No. Plain monospace text.
- Q: Which links become anchors? → A: Only addresses that parse as `https:`. Anything else produces no link.
- Q: Do saved conversations keep technical blocks? → A: Yes. They are re-checked on load like career blocks; an invalid block is dropped and the thread kept.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Inspect projects and architecture (Priority: P1)

A developer asks about Roselle's projects and system design and sees project cards (name, tagline, stack, status, GitHub link) and an architecture diagram (node pipeline plus numbered data-flow steps) beneath the reply.

**Why this priority**: This shows engineering depth directly in the conversation.

**Independent Test**: Deliver a reply with project cards and an architecture diagram and check both appear.

**Acceptance Scenarios**:

1. **Given** a reply carries project cards and an architecture diagram, **When** it renders on desktop or mobile, **Then** stacks and GitHub links, the left-to-right node pipeline and the numbered flow steps display cleanly.
2. **Given** a card's GitHub address is not an https address, **When** the card renders, **Then** no link is created for it.

### User Story 2 - Compare trade-offs (Priority: P1)

A developer sees a table with Dimension, chosen, alternative and Rationale columns, headed by the block's own chosen and alternative labels.

**Why this priority**: Design reasoning is the main signal for engineers.

**Independent Test**: Deliver a trade-off block at 390px and scroll the table sideways.

**Acceptance Scenarios**:

1. **Given** a trade-off block, **When** it renders, **Then** the four columns appear with the supplied headers.
2. **Given** a narrow screen, **When** the table is wider than the screen, **Then** only the table scrolls sideways and the page does not.

### User Story 3 - Copy a code snippet (Priority: P2)

A developer reads a titled, plain monospace snippet and copies it with one click.

**Why this priority**: Reuse of code is a convenience on top of reading it.

**Independent Test**: Click Copy and read the clipboard.

**Acceptance Scenarios**:

1. **Given** a code snippet, **When** the visitor clicks Copy, **Then** the exact code text is copied and the button shows "Copied" briefly.
2. **Given** copying is unavailable or refused, **When** the visitor clicks Copy, **Then** the button shows "Copy failed" for 2 seconds.

### User Story 4 - Blocks survive reload (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a saved reply contains technical blocks, **When** the page reloads and the thread is reopened, **Then** the blocks render again.

### Edge Cases

- Invalid, unknown, extra-field or duplicate-id blocks are skipped without errors.
- An architecture diagram with no flow steps hides the steps section.
- A link with `javascript:`, `http:` or a malformed address produces no anchor.
- Very long code lines scroll inside the snippet, not the page.
- Block content is always shown as text, never as markup.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The system MUST accept project cards, architecture diagram, trade-off matrix and code snippet blocks in addition to the three career blocks, validated against the server's block contract field for field, including its camelCase field names.
- **FR-002**: Project cards MUST show name, tagline, description, category, stack, status, and an optional architecture summary.
- **FR-003**: A project's GitHub link MUST appear only when its address is a valid https address, and MUST open in a new tab without giving the opened page access to the opener.
- **FR-004**: The architecture diagram MUST list nodes left to right in the given order with arrows between them, scrolling sideways when they do not fit, followed by numbered flow steps and optional scalability notes.
- **FR-005**: The trade-off table MUST show Dimension, the chosen header, the alternative header and Rationale columns, and scroll sideways on narrow screens without widening the page.
- **FR-006**: The code snippet MUST show title, filename, language and optional caption with plain monospace text, no highlighting.
- **FR-007**: Copy MUST place the exact code on the clipboard and show "Copied" for 2 seconds; on failure it MUST show "Copy failed" for 2 seconds.
- **FR-008**: Block content MUST be rendered as text only; no markup strings are interpreted.
- **FR-009**: Technical blocks MUST be saved, re-validated per block on load and restored, with no change to the stored-history version; an invalid saved block is dropped without losing the thread.
- **FR-010**: One shared helper MUST decide whether an address is a safe https link, for reuse by other views.

### Key Entities

- **Technical block**: project cards, architecture diagram, trade-off matrix or code snippet, each with an identifier and kind-specific content.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of valid technical blocks in a reply are visible beneath its text.
- **SC-002**: Zero links are created for non-https addresses.
- **SC-003**: Pages showing technical blocks have no horizontal page scrolling at 390px width.
- **SC-004**: Copy places byte-identical code on the clipboard in 100% of successful attempts.
- **SC-005**: Saved technical blocks appear again after reload in 100% of cases.

## Assumptions

- The reply stream already delivers blocks in the shape defined by the server's block contract.
- Follow-up prompts and the projects browser are out of scope (other stories).
- Copy-button feedback lasts 2 seconds, matching the existing copy-email button.
