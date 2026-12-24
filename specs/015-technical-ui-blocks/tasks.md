# Tasks: Technical Adaptive Blocks

Paths relative to `frontendv2/`. `PC` = `src/features/portfolio-chat`.

## Phase 1: Foundational

- [x] T001 [GL-71] Add fixtures in tests/fixtures/technical-blocks.ts
- [x] T002 [GL-71] Write failing schema and `toSafeHttpsUrl` tests (FR-001, FR-003, FR-010) in tests/unit/adaptive-blocks.test.ts
- [x] T003 [GL-71] Add four Zod schemas and `toSafeHttpsUrl` in PC/adaptive-blocks.ts

## Phase 2: US1 Projects and architecture (P1)

- [x] T004 [GL-71] [US1] Write failing render tests (FR-002..FR-004, FR-008, unsafe link) in tests/unit/technical-blocks-render.test.ts
- [x] T005 [US1] [GL-71] Add PC/components/blocks/project-cards-block.tsx and architecture-diagram-block.tsx

## Phase 3: US2 Trade-offs (P1)

- [x] T006 [GL-71] [US2] Add PC/components/blocks/tradeoff-matrix-block.tsx (FR-005)

## Phase 4: US3 Code snippet (P2)

- [x] T007 [GL-71] [US3] Add PC/components/blocks/code-snippet-block.tsx with copy states (FR-006, FR-007)

## Phase 5: US4 Registry and reload (P2)

- [x] T008 [GL-71] [US4] Register the four blocks in PC/components/blocks/adaptive-block-registry.tsx
- [x] T009 [GL-71] [US4] Write e2e tests for TC-1.4b-01..03, reload, 390px in tests/e2e/technical-blocks.spec.ts

## Dependencies

Phase 1 → Phases 2–4 → Phase 5.
