# Feature Specification: Grounded Live AI Replies per Lens

**Feature Branch**: `bot/GL-67-1-6a-be-portfolio-run-grounded-2-node-la`

**Created**: 2026-12-24

**Status**: Ready

**Jira Key**: [GL-67](https://the-three-devsketeers.atlassian.net/browse/GL-67)

**Jira Reference**: epic GL-59; builds on GL-60 (chat stream), GL-64 (UI blocks); GL-73 (rate limits) and GL-69/GL-71 (frontend) build on it.

**Input**: "Run a grounded 2-node workflow per lens": replace the deterministic reply planner with live model answers grounded only in the portfolio dataset.

## User Scenarios & Testing *(mandatory)*

Visitors choose a recruiter, developer, or founder/client lens and ask about Roselle's work.

### User Story 1 - Grounded, lens-adapted live answer (Priority: P1)

A visitor asks a question. The answer is written live, in the tone of the chosen lens, using only facts from the portfolio dataset, followed by structured blocks, follow-up prompts, and the end marker.

**Why this priority**: It is the core value of the story.

**Independent Test**: Ask one question under each lens with a scripted model and check the framing, the frame order, and that the model received only dataset facts.

**Acceptance Scenarios**:

1. **Given** a valid chat request with up to 8 prior messages under recruiter, developer, or client, **When** the reply streams, **Then** grounding is chosen only from the portfolio dataset and the stream carries text, validated blocks, one follow-ups event of 1 to 4 prompts, then done.
2. **Given** a question that names a project from the dataset, **When** the reply is prepared, **Then** that project's facts are the grounding.
3. **Given** more than 8 prior messages, **When** the model is called, **Then** only the last 8 are sent.

### User Story 2 - Off-topic requests are declined (Priority: P1)

A visitor asks for something unrelated, such as a script that scrapes a social network. The assistant politely declines and points back to Roselle's engineering work.

**Why this priority**: The assistant must not become a free general-purpose tool.

**Independent Test**: Send the scraping request and check for a refusal, no blocks, and follow-ups about Roselle's work.

**Acceptance Scenarios**:

1. **Given** an unrelated request, **When** the workflow handles it, **Then** the reply declines and redirects, and no block (including no code snippet) is sent.
2. **Given** an unrelated request, **When** the model is called, **Then** it is called exactly once and receives no portfolio grounding.

### User Story 3 - Missing or rejected credentials fail closed (Priority: P1)

If the model service cannot be used, the visitor gets a clear unavailable response and the service stays healthy.

**Why this priority**: Security and operability; later stories rely on the response shape.

**Independent Test**: Call the endpoint with no credentials and with a model that rejects before its first token.

**Acceptance Scenarios**:

1. **Given** no credentials resolve, or the model rejects the call before the first token, **When** the chat endpoint is called, **Then** the response is 503 with `{"error": "llm_unavailable"}` and cross-origin headers.
2. **Given** that failure, **Then** no configuration value appears in the response or logs.
3. **Given** no credentials, **When** the app starts and the health endpoint is called, **Then** it returns 200.

### User Story 4 - A malformed block never breaks the reply (Priority: P1)

**Acceptance Scenarios**:

1. **Given** the model returns a block that fails validation, **When** the reply streams, **Then** that block is dropped and logged, and the text, the remaining blocks, follow-ups, and done still arrive.

### Edge Cases

- The model fails after the first token: one generic error event ends the stream, with no done.
- The model produces no text at all: treated as a failure before the first token (503).
- The model output has no block section or an unreadable one: text, default follow-ups, and done still arrive.
- The model returns no usable follow-ups: server-chosen defaults for the topic are sent.
- The visitor disconnects mid-stream: nothing more is sent and no error is logged.
- A code snippet block when the dataset grounding for the reply holds no code: dropped.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST answer each valid chat request with at most one model call; preparing the grounding MUST make no model call.
- **FR-002**: The system MUST choose grounding only from the portfolio dataset (topic, matching project ids by case-insensitive name or id, lens) and MUST NOT add or change dataset facts.
- **FR-003**: The reply text MUST be adapted to the visitor's lens (recruiter, developer, client).
- **FR-004**: The stream MUST keep the existing frame order: text, then validated blocks, then exactly one follow-ups event (1 to 4 prompts), then done; a failure after the response starts MUST be one generic error event.
- **FR-005**: Every model-produced block MUST be validated with the existing block contract; invalid blocks MUST be dropped and logged without block content.
- **FR-006**: An off-topic request MUST still cause one model call, with decline-and-redirect instructions and no grounding; every block of that reply MUST be dropped and follow-ups MUST point back to Roselle's work.
- **FR-007**: A code snippet block MUST be dropped unless the reply's grounding contains the dataset code sample.
- **FR-008**: Only the last 8 history messages MUST be sent to the model; the accepted request limits are unchanged.
- **FR-009**: The model MUST be Claude Haiku on Amazon Bedrock by default, configurable by model id, region, and output cap (default 1500 tokens), with thinking disabled and no temperature, top_p, or top_k sent.
- **FR-010**: Credentials MUST come from the standard AWS chain; there is no API key setting. Missing credentials, or a rejection before the first token, MUST return 503 `{"error": "llm_unavailable"}` with cross-origin headers, never exposing configuration values.
- **FR-011**: The application MUST start and serve the health endpoint without credentials.
- **FR-012**: The system MUST log the time to the first streamed text per request (duration and lens only, never message content).
- **FR-013**: Tests MUST run with no credentials and no network, using a scripted fake model that counts its calls.
- **FR-014**: The sample dataset values and their placeholder markers MUST stay unchanged, and the README MUST carry a TODO that the content is sample data to be replaced before launch.

### Key Entities

- **Chat state**: lens, topic, matched project ids, grounding facts, off-topic flag, last 8 messages.
- **Grounding**: the dataset subset sent to the model for one reply.
- **Model reply**: text, then a block section with blocks and follow-up prompts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For each of the three lenses, a scripted reply streams in the order text, blocks, follow-ups, done.
- **SC-002**: 100% of off-topic test requests produce zero blocks and one model call.
- **SC-003**: With no credentials, 100% of chat calls return 503 `llm_unavailable` and the health check returns 200.
- **SC-004**: A reply with one invalid block among valid ones delivers all valid blocks and done.
- **SC-005**: The full test suite and lint pass with no credentials and no network.

## Assumptions

- Owner decision 2026-12-24: build on the sample dataset as it is; verified content replaces it before launch.
- Rate limits and the daily cap (GL-73) and deployment (GL-74) are out of scope; the model dependency is the seam they reuse.
- Off-topic detection is a fixed, rule-based check with no model call; requests it misses are still guarded by the model's instructions and the code-snippet rule.
- Persona wire values and request limits (history up to 20 accepted) are unchanged.
