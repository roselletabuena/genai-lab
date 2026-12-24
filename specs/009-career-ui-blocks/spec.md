# Feature Specification: Career Adaptive Blocks in Portfolio Chat

**Feature Branch**: `feat/GL-65-career-ui-blocks`

**Created**: 2026-12-24

**Status**: Ready

**Jira Reference**: [GL-65](https://the-three-devsketeers.atlassian.net/browse/GL-65) — 1.4a FE (Parent Epic: GL-59; Blocked by: GL-62 done, GL-64 done; Blocks: GL-66, GL-71)

**Input**: Jira GL-65, plus the instruction that the existing `/portfolio` page is the visual inspiration.

## Clarifications

### Session 2026-12-24

- Q: Should a restored conversation keep its career blocks? → A: Yes. Save valid blocks with their reply; re-check them on load and drop any that are no longer valid.
- Q: How much formatting should reply text support? → A: Match the `/portfolio` page: paragraphs, bold and inline code. Everything else shows as literal text.
- Q: What is the initial state of the career timeline, and can several roles be open? → A: Match `/portfolio`: the first role starts open and at most one role is open at a time.
- Q: What happens to valid block kinds that belong to the technical story (GL-71)? → A: Skip them silently, exactly like unknown kinds, until GL-71 adds them.
- Q: Are suggested follow-up prompts part of this story? → A: No. They are not in the GL-65 acceptance criteria.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Scan career answers as structured blocks (Priority: P1)

A recruiter or founder asks about Roselle's career and sees impact metrics and skill and certification badges beneath the reply text, in the same monochrome style as `/portfolio`.

**Why this priority**: This is the core value: qualifications readable in seconds.

**Independent Test**: Deliver a reply containing metrics and skills blocks and confirm both appear below the text.

**Acceptance Scenarios**:

1. **Given** a reply carries valid impact metrics, career timeline or skills and certifications blocks, **When** it is received, **Then** each appears beneath the reply text in the order received.
2. **Given** a saved conversation containing blocks, **When** the visitor reopens it after a reload, **Then** the same blocks appear.

### User Story 2 - Expand a career timeline (Priority: P2)

The visitor opens a role to read its summary, highlights and technology tags.

**Why this priority**: Adds depth without a wall of text.

**Independent Test**: Deliver a two-role timeline and select the second role.

**Acceptance Scenarios**:

1. **Given** a timeline is shown, **When** the visitor selects a collapsed role, **Then** it expands smoothly to show summary, highlights and technology tags, and is announced as expanded.
2. **Given** a role is open, **When** the visitor selects it again, **Then** it collapses.

### User Story 3 - Stay safe and readable with bad input (Priority: P1)

Malformed blocks and hostile text never break or take over the page.

**Why this priority**: A portfolio that crashes or runs injected content damages trust.

**Independent Test**: Deliver an unknown block, an incomplete block and script text.

**Acceptance Scenarios**:

1. **Given** a block of unknown kind or with missing required fields, **When** it is received, **Then** it is skipped, the reply text stays readable and nothing errors.
2. **Given** reply text containing `<script>alert(1)</script>`, **When** it is shown, **Then** it appears as plain text and never runs.

### Edge Cases

- Two blocks with the same identifier: only the first is shown.
- A block with unexpected extra fields is treated as invalid.
- The visitor stops a reply: blocks already received stay with it.
- A saved conversation with a tampered block: the block is dropped and the text is kept.
- Unclosed bold or code markers appear literally.
- Narrow (mobile) screens show blocks without horizontal page scrolling.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The system MUST show impact metrics, career timeline, and skills and certifications blocks beneath the reply they arrived with, in arrival order.
- **FR-002**: The system MUST accept only that closed set of block kinds and MUST validate every block against its required fields before showing it.
- **FR-003**: The system MUST skip invalid, unknown or duplicate blocks without interrupting the reply or raising an error.
- **FR-004**: The timeline MUST open the first role by default, keep at most one role open, toggle by pointer or keyboard, and expose the expanded state to assistive technology.
- **FR-005**: Content of a collapsed role MUST NOT be visible, focusable or announced.
- **FR-006**: Expansion MUST animate smoothly, and MUST NOT animate for visitors who prefer reduced motion.
- **FR-007**: Reply text MUST render paragraphs, bold and inline code, and MUST show any markup as literal text without ever interpreting it.
- **FR-008**: Valid blocks MUST be saved with their reply, re-validated on load, and restored; conversations saved before this feature MUST still load.
- **FR-009**: Blocks MUST follow the monochrome visual language of `/portfolio` in light and dark themes and fit mobile widths.

### Key Entities

- **Career block**: One structured answer part of a known kind, with an identifier and kind-specific content.
- **Assistant reply**: Text plus zero or more career blocks.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of valid career blocks in a reply are visible beneath its text.
- **SC-002**: A visitor reaches any role's details with one selection.
- **SC-003**: Invalid block inputs cause zero visible errors and zero lost reply text.
- **SC-004**: Hostile markup in replies executes zero times.
- **SC-005**: Pages showing blocks have no horizontal scrolling at 375px width.

## Assumptions

- The reply stream already delivers blocks in the shape defined by GL-64.
- The server-side chat relay for the new workspace belongs to GL-69 and is not built here; verification uses a simulated reply stream.
- Out of scope: project cards, architecture diagrams, trade-off matrices, code snippets (GL-71), follow-up prompts, and the schema inspector shown in the mockup.
