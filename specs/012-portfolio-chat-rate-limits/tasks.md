# Tasks: Per-Visitor Rate Limits and Daily Request Cap

Paths are relative to `ai_services/`.

## Phase 1: Foundational

- [x] T001 [GL-73] Add limit settings to src/ai_services/portfolio/config.py and list them in .env.example (FR-009)
- [x] T002 [GL-73] Make the test client fixture use an in-memory store in tests/portfolio/conftest.py (FR-010)

## Phase 2: User Stories 1-5 (P1)

- [x] T003 [US1] [GL-73] Write failing tests for per-visitor 429, Retry-After, forged X-Forwarded-For, 422 not counted in tests/portfolio/test_rate_limit.py (FR-002, FR-007)
- [x] T004 [US2] [GL-73] Write failing tests for the daily cap across two clients and refused requests not using the cap in tests/portfolio/test_rate_limit.py (FR-003)
- [x] T005 [US3] [GL-73] Write a test that normal traffic streams and calls the model once in tests/portfolio/test_rate_limit.py (FR-004)
- [x] T006 [US4] [GL-73] Write failing tests for store failure and missing table giving 503 with zero model calls in tests/portfolio/test_rate_limit.py (FR-005)
- [x] T007 [US5] [GL-73] Write failing tests for CORS headers on 429 and 503 in tests/portfolio/test_rate_limit.py (FR-008)
- [x] T008 [GL-73] Implement the store protocol, in-memory store, DynamoDB store and enforce_limits in src/ai_services/portfolio/services/rate_limit.py (FR-001, FR-006)
- [x] T009 [GL-73] Wire the dependency in src/ai_services/portfolio/routers/chat.py and handlers in src/ai_services/portfolio/main.py (FR-001, FR-008)
- [x] T010 [GL-73] Cover the DynamoDB store with a stub client in tests/portfolio/test_rate_limit.py (FR-006)

## Phase 3: Polish

- [x] T011 [GL-73] Document the limits and the deferred table in README.md (FR-009)
