# Tasks: Grounded Live AI Replies per Lens

Paths are relative to `ai_services/`.

## Phase 1: Foundational

- [x] T001 [GL-67] Add `langgraph`, `langchain-aws`, `boto3` to pyproject.toml and the model settings to src/ai_services/portfolio/config.py (FR-009)
- [x] T002 [GL-67] Add FakeLLM and client fixtures in tests/portfolio/conftest.py (FR-013)

## Phase 2: User Story 1 - grounded lens-adapted answer (P1)

- [x] T003 [US1] [GL-67] Write failing tests for routing state, grounding, project matching, frame order per lens, one call, last 8 messages in tests/portfolio/test_chat_graph.py and tests/portfolio/test_chat.py (FR-001, FR-002, FR-003, FR-004, FR-008)
- [x] T004 [US1] [GL-67] Implement the reply parser in src/ai_services/portfolio/services/chat_stream.py
- [x] T005 [US1] [GL-67] Implement the two-node graph in src/ai_services/portfolio/services/chat_graph.py
- [x] T006 [US1] [GL-67] Stream graph events and log time to first token in src/ai_services/portfolio/routers/chat.py (FR-012)

## Phase 3: User Story 2 - off-topic guardrail (P1)

- [x] T007 [US2] [GL-67] Write failing tests for refusal, no blocks, one call, no grounding (FR-006, FR-007) in tests/portfolio/test_chat.py
- [x] T008 [US2] [GL-67] Add off-topic detection and block dropping in src/ai_services/portfolio/services/chat_graph.py

## Phase 4: User Story 3 - fail closed (P1)

- [x] T009 [US3] [GL-67] Write failing tests for 503 without credentials, rejection before first token, error after, health 200 (FR-010, FR-011) in tests/portfolio/test_chat.py
- [x] T010 [US3] [GL-67] Add the Bedrock client, get_llm, LLMUnavailable, and its handler in src/ai_services/portfolio/services/llm.py and src/ai_services/portfolio/main.py

## Phase 5: User Story 4 - malformed block (P1)

- [x] T011 [US4] [GL-67] Write tests that an invalid block is dropped while the rest and done arrive (FR-005) in tests/portfolio/test_chat.py

## Phase 6: Polish

- [x] T012 [GL-67] Document variables and the sample-data TODO in .env.example and README.md (FR-014)
