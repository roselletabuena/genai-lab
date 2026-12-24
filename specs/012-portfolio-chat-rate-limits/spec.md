# Feature Specification: Per-Visitor Rate Limits and Daily Request Cap

**Feature Branch**: `bot/GL-73-1-6b-be-portfolio-enforce-per-visitor-ra`

**Created**: 2026-12-24

**Status**: Ready

**Jira Key**: [GL-73](https://the-three-devsketeers.atlassian.net/browse/GL-73)

**Jira Reference**: epic GL-59; builds on GL-67 (grounded chat); GL-68 (rate-limit notice) and GL-74 (deploy) build on it.

**Input**: Public traffic or abuse on the portfolio chat must not cause runaway model bills: limit each visitor and cap the total requests per day, before the model is called.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A visitor cannot flood the chat (Priority: P1)

A visitor who has sent 10 requests in the last 60 seconds is told to wait, and the model is not called.

**Why this priority**: It is the first line of defence against abuse.

**Independent Test**: Set the per-visitor limit to 2, send 3 requests from one client, and check the third is refused and the model ran twice.

**Acceptance Scenarios**:

1. **Given** a visitor has used their allowance in the window, **When** they send another chat request, **Then** the response is 429 `{"error": "rate_limit_exceeded"}` with a `Retry-After` of at least 1 second, and the model is not called.
2. **Given** a visitor changes the `X-Forwarded-For` header on every request, **When** the requests are counted, **Then** they count against the same visitor.
3. **Given** a request body that fails validation, **When** it is sent, **Then** the response is 422 and nothing is counted.

---

### User Story 2 - A daily cap protects the budget (Priority: P1)

Once 500 requests have been accepted today (UTC), every visitor is told the service is at capacity until midnight UTC.

**Why this priority**: It bounds the worst-case daily cost.

**Independent Test**: Set the cap to 3, send 4 requests from 2 clients, and check the fourth is refused and the model ran three times.

**Acceptance Scenarios**:

1. **Given** the daily cap is used up, **When** any visitor sends a chat request, **Then** the response is 429 `{"error": "daily_cap_reached"}` with a `Retry-After` equal to the seconds until 00:00 UTC, and the model is not called.
2. **Given** a visitor over their own limit, **When** they send a request, **Then** it does not use up the daily cap.

---

### User Story 3 - Normal traffic is unaffected (Priority: P1)

A visitor within both limits gets a normal streamed reply.

**Independent Test**: Send one request with generous limits and check a 200 event stream.

**Acceptance Scenarios**:

1. **Given** a visitor within both limits, **When** they send a chat request, **Then** the reply streams as before and the model is called once.

---

### User Story 4 - The counter store failing closes the service (Priority: P1)

If the counters cannot be read or written, the visitor gets an unavailable response rather than unlimited access.

**Independent Test**: Use a store that raises, send one request, and check a 503 and zero model calls.

**Acceptance Scenarios**:

1. **Given** the counter store cannot be reached, **When** a visitor sends a chat request, **Then** the response is 503 `{"error": "llm_unavailable"}` and the model is not called.
2. **Given** no counter table is configured outside development, **When** a request arrives, **Then** it is refused with the same 503.

---

### User Story 5 - Browsers can read the limit responses (Priority: P1)

**Acceptance Scenarios**:

1. **Given** a request from an allowed origin that is over a limit or hits a store failure, **When** the 429 or 503 is returned, **Then** it carries `Access-Control-Allow-Origin` for that origin (and `Retry-After` is exposed to the browser).

### Edge Cases

- Concurrent instances: limits use conditional writes so parallel requests cannot exceed either limit.
- Visitor address: read from the configured proxy header (a JSON value whose `http.sourceIp` is the address) or, when none is configured, the connection's client address; `X-Forwarded-For` is never read. A missing or unreadable header value falls back to the client address.
- Only a hash of the address is stored, never the address.
- Counter records expire on their own after their window or day.
- A refused request is not added to the daily counter; the per-visitor check counts every validated request, refused or not.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Limits MUST run after body validation and before the model dependency, in the order: per-visitor check, then daily cap, then the model.
- **FR-002**: The per-visitor check MUST count every validated request in a sliding window (default 10 per 60 seconds) and refuse with 429 `rate_limit_exceeded` and `Retry-After` (integer seconds, at least 1).
- **FR-003**: The daily check MUST count requests that passed the per-visitor check and refuse with 429 `daily_cap_reached` once the cap (default 500, day resets at 00:00 UTC) is used, with `Retry-After` set to the seconds until the next 00:00 UTC.
- **FR-004**: Every request that passes both checks MUST make exactly one model call.
- **FR-005**: Any counter store error MUST return 503 `{"error": "llm_unavailable"}`; the model MUST NOT be called.
- **FR-006**: Both limits MUST be enforced with conditional writes in a DynamoDB table named by `RATE_LIMIT_TABLE`, separate from the Fastify usage-counter table, with on-demand billing and TTL.
- **FR-007**: The visitor identity MUST be the SHA-256 of the address from `TRUST_PROXY_HEADER` (JSON `http.sourceIp`) or, when empty, the client address; `X-Forwarded-For` MUST NOT be read.
- **FR-008**: Limit and store-failure responses MUST be top-level JSON bodies that pass through the CORS middleware.
- **FR-009**: Settings `RATE_LIMIT_TABLE`, `RATE_LIMIT_PER_VISITOR`, `RATE_LIMIT_WINDOW_SECONDS`, `DAILY_REQUEST_CAP`, `TRUST_PROXY_HEADER` MUST be read from the environment and listed in `.env.example`.
- **FR-010**: Tests MUST use an in-memory store behind the same interface and need no AWS access.
- **FR-011**: The request and stream contract of `POST /api/chat` MUST stay unchanged for allowed requests.

### Key Entities

- **Visitor key**: `visitor#<sha256 of address>`; holds the request times inside the window; expires after the window.
- **Daily counter**: `daily#<YYYY-MM-DD>` (UTC); holds a count; expires after the day.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With a limit of 2, the third request in the window is refused and the model ran twice.
- **SC-002**: With a daily cap of 3 shared by two visitors, the fourth request is refused and the model ran three times.
- **SC-003**: With a failing store, 100% of requests return 503 and the model runs zero times.
- **SC-004**: Every limit response in tests carries the allowed origin header.
- **SC-005**: Changing the forwarding header on each request never gives a visitor a fresh allowance.
- **SC-006**: Tests and lint pass with no AWS credentials.

## Assumptions

- Out of scope: a token-based ceiling; the spend guardrail for v1.0 is the request cap times the output-token cap.
- The limits table definition belongs in infrastructure (`PortfolioChatLimitsTable`, `PortfolioChatLimits-${Environment}`, key `pk`, TTL `expiresAt`); this bot run may not edit `infra/`, so the template and the table-scoped IAM wiring are left to the deployment story (GL-74). The existing push-triggered backend deploy covers `infra/**`, so that story must put the table in a separate manually deployed stack.
- With no table configured, a development or test environment uses an in-memory store (single process only); any other environment fails closed with 503.
- A missing or unreadable proxy header falls back to the client address.
- Persona wire values and request limits are unchanged.
