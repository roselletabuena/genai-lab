# Implementation Plan: Friendly Rate-Limit Notice

**Spec**: [spec.md](spec.md) | **Jira**: GL-68

## Summary

Add a `LimitNotice` component and render it in the workspace for 429 error kinds.

## Constitution Check

- I TDD at public seams: unit test renders the component; e2e mocks `/api/chat` (external boundary only). PASS
- III Validation: error kinds come from the already-validated client. PASS
- II, IV, V: n/a or followed by the bot. PASS

## Structure (under `frontendv2/`)

- `src/features/portfolio-chat/components/limit-notice.tsx` (new)
- `src/features/portfolio-chat/components/portfolio-chat-workspace.tsx` (render branch)
- `src/features/portfolio-chat/index.ts` (export)
- `tests/unit/limit-notice.test.ts`, `tests/e2e/rate-limit.spec.ts` (new)
