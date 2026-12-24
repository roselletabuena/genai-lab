# Implementation Plan: Career Adaptive Blocks

**Branch**: `feat/GL-65-career-ui-blocks` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

## Summary

Parse `ui_block` SSE frames in `frontendv2`, validate them with a closed Zod union, render the three career
blocks under the reply (ported from the `/portfolio` components in `frontend/`), render prose through a
React-only formatter, and persist valid blocks with the thread.

## Technical Context

- TypeScript 7 strict, Next.js 16, React 19, Tailwind v4, Zod 4, lucide-react. No new dependencies.
- Storage: existing `roselle-chat-store` v1 in localStorage (additive optional `blocks` field).
- Testing: `node --test` with `tsx` and `react-dom/server`; Playwright with mocked `/api/chat`.

## Constitution Check

| Principle | Status |
| :-- | :-- |
| I. TDD at public seams | Pass: failing tests precede each slice |
| II. Isolated worktree | Pass |
| III. Zod at boundaries | Pass: stream frames and stored data validated |
| IV. Atomic commits | Pass |
| V. LocalStack parity | N/A: client-only |

## Structure

```text
frontendv2/src/features/portfolio-chat/
├── adaptive-blocks.ts               # Zod union, parseCareerBlock(s), appendBlock
├── chat-stream.ts                   # SSE reader moved out of the workspace component
├── chat-store.ts                    # persist blocks
└── components/
    ├── safe-prose.tsx
    └── blocks/{adaptive-block-registry,impact-metrics-block,experience-timeline-block,skills-certs-block}.tsx
```

## Design notes

- Animation: CSS `grid-template-rows` 0fr→1fr; collapsed panel is `invisible` and `inert`; `motion-reduce:transition-none`.
- No `dangerouslySetInnerHTML`; React text escaping covers FR-007.
- Stored messages keep `blocks` as parsed, deduplicated career blocks; anything else is dropped on read.
- Out of scope: `/api/chat` route handler (GL-69).
