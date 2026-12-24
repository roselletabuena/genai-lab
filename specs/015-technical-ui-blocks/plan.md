# Implementation Plan: Technical Adaptive Blocks

**Spec**: [spec.md](spec.md) | **Jira**: [GL-71](https://the-three-devsketeers.atlassian.net/browse/GL-71)

## Summary

Add four technical block schemas to the closed registry, four presentational components, and the shared `toSafeHttpsUrl` helper. Persistence and streaming already route through the registry parser.

## Technical Context

TypeScript strict, Next.js 16 / React 19, Tailwind v4, Zod, `node:test` unit tests (`renderToStaticMarkup`), Playwright e2e. Frontend only (`frontendv2/`).

## Constitution Check

- I TDD at seams: failing unit tests (parse, render, link safety, copy helper) and e2e written first. PASS
- II Worktree: provided by bot. PASS
- III Schema validation: Zod at the stream and storage boundaries. PASS
- IV Atomic commits / Jira: handled by the bot. PASS
- V LocalStack: not applicable (no infra). PASS

## Structure

```text
frontendv2/src/features/portfolio-chat/adaptive-blocks.ts          (schemas, toSafeHttpsUrl)
frontendv2/src/features/portfolio-chat/components/blocks/
  adaptive-block-registry.tsx  project-cards-block.tsx  architecture-diagram-block.tsx
  tradeoff-matrix-block.tsx    code-snippet-block.tsx
frontendv2/tests/{unit/adaptive-blocks.test.ts, unit/technical-blocks-render.test.ts,
  fixtures/technical-blocks.ts, e2e/technical-blocks.spec.ts}
```
