# Quickstart

```bash
cd frontendv2
npm run typecheck && npm test && npm run build && npm run test:e2e
```

Manual: run the app, mock `/api/chat` with an SSE body containing `tests/fixtures/technical-blocks.ts` blocks (see `tests/e2e/technical-blocks.spec.ts`).
