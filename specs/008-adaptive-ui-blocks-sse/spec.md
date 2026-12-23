# Feature Specification: Adaptive UI Blocks in Portfolio Chat Replies

**Feature Branch**: `feat/GL-64-adaptive-ui-blocks-sse`

**Created**: 2026-12-24

**Status**: Ready

**Jira Reference**: [GL-64](https://the-three-devsketeers.atlassian.net/browse/GL-64) (epic GL-59; blocked by GL-60, which is Done; blocks GL-65 and GL-67)

**Input**: User description: "1.4 BE [Portfolio] Emit validated Adaptive UI blocks and follow-up prompts in the chat stream, tailored to the visitor's lens"

## User Scenarios & Testing *(mandatory)*

The direct consumer is the portfolio web client. The people served are visitors who chose a recruiter, developer, or founder/client lens.

### User Story 1 - Structured evidence alongside the answer (Priority: P1)

A visitor asks about experience, projects, or enterprise search. The reply streams as prose, followed by structured blocks and suggested follow-up prompts, and then ends.

**Why this priority**: It is the core of the story and unblocks the block renderer (GL-65).

**Independent Test**: Ask one question per topic and inspect the order and shape of the streamed events.

**Acceptance Scenarios**:

1. **Given** a valid chat request about experience, projects, or enterprise search, **When** the reply streams, **Then** text events come first, followed by one or more `ui_block` events, then one `follow_ups` event, then `done`.
2. **Given** the question "Explain your enterprise search architecture." under any lens, **When** the reply streams, **Then** it includes an `architecture_diagram` block and a `tradeoff_matrix` block.

### User Story 2 - Lens-aware framing and block selection (Priority: P2)

The same topic is framed and illustrated differently for each lens.

**Why this priority**: Persona adaptation is the product's differentiator, but it builds on Story 1.

**Independent Test**: Send one topic under all three lenses and compare the prose and the block types.

**Acceptance Scenarios**:

1. **Given** the same experience question, **When** it is sent as recruiter, developer, and client, **Then** each reply has distinct framing and a distinct, lens-appropriate set of blocks.

### User Story 3 - A bad block never breaks the reply (Priority: P1)

A block that does not satisfy its contract is left out and recorded, and the rest of the reply arrives normally.

**Why this priority**: The client must be able to trust every block it receives, and live model output (GL-67) will make malformed blocks likely.

**Independent Test**: Feed a malformed block into the reply pipeline and confirm it is absent while prose, valid blocks, and `done` still arrive.

**Acceptance Scenarios**:

1. **Given** a block missing a required field or with an unknown `type`, **When** the reply streams, **Then** that block is not emitted, the drop is logged, and the stream still ends with `done` and a successful response status.

### Edge Cases

- A question matching none of the known topics still receives lens-framed prose, a follow-up prompt list, and `done`, with a general capability block.
- A question matching several topics resolves to exactly one, in a fixed precedence order.
- Every block for a topic is malformed: prose, follow-ups, and `done` are still delivered.
- The visitor disconnects while blocks are being sent: nothing more is sent and no error is logged.
- An unexpected failure mid-stream still ends with the existing `error` event and no `done`.

## Clarifications

### Session 2026-12-24

- Q: Which topic wins when a question matches several? → A: Enterprise search, then experience, then projects, then general.
- Q: Do fallback (unrecognised) questions get blocks? → A: Yes, one general capability block, matching the current client behaviour.
- Q: Should blocks carry the same id on every reply? → A: No. Ids are unique per reply so the client can use them as list keys across turns.
- Q: Are optional fields with no value sent? → A: No, they are omitted, because the client contract treats them as absent rather than null.
- Q: May text lengths or list sizes be empty? → A: No. Required text and required lists must be non-empty.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST define a closed set of exactly seven block types: `impact_metrics`, `experience_timeline`, `project_cards`, `architecture_diagram`, `tradeoff_matrix`, `skills_certs`, and `code_snippet`.
- **FR-002**: Each block's field names and required/optional fields MUST match the web client's existing block contract.
- **FR-003**: Every block MUST be validated against the closed set immediately before it is sent. Unknown fields, unknown types, and missing required fields are invalid.
- **FR-004**: An invalid block MUST be dropped and logged, without logging the block's content, and MUST NOT interrupt the stream.
- **FR-005**: A successful reply MUST send events in this order: text events, `ui_block` events, one `follow_ups` event, `done`.
- **FR-006**: The `follow_ups` event MUST carry between one and four non-empty prompts.
- **FR-007**: The system MUST recognise the topics experience, projects, and enterprise search from the question, with a general fallback for anything else.
- **FR-008**: Prose framing and block selection MUST differ between the recruiter, developer, and client lenses for the same topic.
- **FR-009**: Block content MUST come from the curated portfolio data already in the repository, and values marked there as placeholders MUST stay marked as placeholders.
- **FR-010**: Existing request validation, disconnect handling, and error handling MUST be unchanged.
- **FR-011**: Topic precedence MUST be enterprise search, experience, projects, general.
- **FR-012**: Block ids MUST be unique across replies, and optional fields without a value MUST be omitted.
- **FR-013**: Required text and required lists MUST be non-empty for a block to be valid.

### Key Entities

- **Block**: One structured, typed piece of portfolio evidence, identified by its `type` and an `id`.
- **Reply plan**: The prose, ordered blocks, and follow-up prompts chosen for a topic and lens.
- **Stream event**: One frame of the reply: text, block, follow-ups, done, or error.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of blocks received by the client satisfy the block contract.
- **SC-002**: All nine combinations of the three named topics and three lenses deliver at least one block and at least one follow-up prompt.
- **SC-003**: For each named topic, no two lenses receive identical prose or an identical set of block types.
- **SC-004**: A malformed block causes zero failed replies.

## Assumptions

- Live model or tool-calling generation is out of scope (GL-67). Replies are deterministic.
- Rendering the blocks is out of scope (GL-65 and the technical-block story).
- Replacing placeholder portfolio data with verified data is out of scope and belongs to the portfolio owner.
- The topic is chosen from the current question only; earlier turns do not change it.
