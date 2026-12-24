# Quickstart: Profile & Resume View

```bash
cd frontendv2
npm ci --no-workspaces
npm test && npm run typecheck && npm run build
npm run test:e2e
npm run dev   # http://localhost:3000
```

Manual check:

1. Select "Profile & Resume": name, bio, GitHub link, email and both buttons appear.
2. Select "Copy email" and paste: `hello@roselle.dev`.
3. Select "Ask AI about my experience": Chat opens with one new question. Without the GL-69 relay the
   reply shows "Chat request failed (404)".

## Adding the remaining content

Edit `frontendv2/src/features/portfolio-chat/portfolio-data.ts`, then run `npm test`; it rejects
incomplete entries and placeholder wording. A section appears as soon as its list is non-empty.
