# Tasks: Career Adaptive Blocks

Paths are relative to `frontendv2/`. `PC` = `src/features/portfolio-chat`.

## Phase 1: Foundational

- [X] T001 Write failing schema tests (valid, unknown, missing, extra, duplicate; FR-002, FR-003) in tests/unit/adaptive-blocks.test.ts
- [X] T002 Implement closed Zod union and helpers in src/features/portfolio-chat/adaptive-blocks.ts
- [X] T003 Write failing stream tests (ui_block, error, unknown frames; FR-003) in tests/unit/chat-stream.test.ts
- [X] T004 Extract SSE reader into src/features/portfolio-chat/chat-stream.ts

## Phase 2: US1 Structured blocks (P1)

- [X] T005 [US1] Write failing render tests (FR-001, order) in tests/unit/career-blocks-render.test.ts
- [X] T006 [US1] Add block components and registry in src/features/portfolio-chat/components/blocks/
- [X] T007 [US1] Write failing persistence tests (FR-008) in tests/unit/chat-store.test.ts
- [X] T008 [US1] Persist and restore blocks in src/features/portfolio-chat/chat-store.ts
- [X] T009 [US1] Wire blocks into src/features/portfolio-chat/components/portfolio-chat-workspace.tsx

## Phase 3: US3 Safety (P1)

- [X] T010 [US3] Write failing XSS and formatting tests (FR-007) in tests/unit/safe-prose.test.ts
- [X] T011 [US3] Implement src/features/portfolio-chat/components/safe-prose.tsx and use it for replies

## Phase 4: US2 Timeline (P2)

- [X] T012 [US2] Write failing browser tests for TC-1.4a-01..04, collapse, reload, 375px (FR-004, FR-005, SC-005) in tests/e2e/career-blocks.spec.ts
- [X] T013 [US2] Accordion state, animation and reduced motion (FR-006) in src/features/portfolio-chat/components/blocks/experience-timeline-block.tsx

## Phase 5: Polish

- [X] T014 Check light/dark and mobile (FR-009); run tests, typecheck, build, npm run verify, graph refresh

## Dependencies

Phase 1 → US1 → US3 and US2.
