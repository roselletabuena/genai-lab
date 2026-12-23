# Tasks: Adaptive UI Blocks in Portfolio Chat Replies

Paths are relative to `ai_services/`.

## Phase 1: Foundational

- [X] T001 Write failing contract tests for the seven block types, field names, and omitted optionals (FR-001, FR-002, FR-013) in tests/portfolio/test_blocks.py
- [X] T002 Implement block models, union, and validate_block in src/ai_services/portfolio/blocks.py

## Phase 2: User Story 3 - bad blocks never break a reply (P1)

- [X] T003 [US3] Write failing tests for dropped and content-free logged blocks, all-invalid case, and disconnect during blocks (FR-003, FR-004, FR-010) in tests/portfolio/test_blocks.py

## Phase 3: User Story 1 - structured evidence (P1)

- [X] T004 [US1] Write failing tests for frame order, enterprise search blocks, follow-ups bounds, and unique ids, placeholder markers (FR-005, FR-006, FR-009, FR-012) in tests/portfolio/test_chat.py
- [X] T005 [US1] Add UIBlockEvent and FollowUpsEvent in src/ai_services/portfolio/schemas.py
- [X] T006 [US1] Add curated block content in src/ai_services/portfolio/services/portfolio_data.py (FR-009)
- [X] T007 [US1] Add reply planner in src/ai_services/portfolio/services/chat_stream.py
- [X] T008 [US1] [US3] Emit validated ui_block and follow_ups frames in src/ai_services/portfolio/routers/chat.py

## Phase 4: User Story 2 - lens awareness (P2)

- [X] T009 [US2] Write failing tests for topic precedence, fallback, and per-lens prose and block sets (FR-007, FR-008, FR-011) in tests/portfolio/test_chat.py
- [X] T010 [US2] Add per-lens framing and block selection in src/ai_services/portfolio/services/chat_stream.py

## Phase 5: Polish

- [X] T011 Document the new frames in README.md
- [X] T012 Run pytest, ruff, npm run graph:generate, and npm run verify
