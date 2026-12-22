<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md — `frontendv2` Architecture & Coding Standards

This document is the standard for AI coding agents and developers working in `frontendv2/`. It complements the root [AGENTS.md](file:///AGENTS.md).

## 1. Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **UI Runtime**: React 19
- **Language**: TypeScript 7 (strict mode, `@/*` mapped to `./src/*`)
- **Status**: Standalone package (not yet registered in root npm `workspaces`). Install commands inside `frontendv2/` should use `--no-workspaces` until integrated.

## 2. Folder Structure

```text
frontendv2/
├── public/                        # Static assets (images, icons, fonts)
└── src/
    ├── app/                       # Thin routing, layouts, and boundaries ONLY
    │   └── api/                   # BFF / SSE proxy Route Handlers (server-only secrets)
    ├── components/
    │   └── ui/                    # Shared, domain-agnostic UI primitives
    ├── features/                  # Vertical slices grouped by domain
    │   └── portfolio-chat/        # Reference feature slice (add subfolders only when needed)
    └── lib/                       # Fetch/SSE helpers, env validation, config, utilities
```

> Grow organically: add route groups (e.g. `(marketing)/`), `config/`, `providers/`, `tests/e2e/`, or feature subfolders (`components/`, `hooks/`, `api/`) only when a concrete need arises.

## 3. Architectural & Boundary Rules

1. **Thin `src/app/`**: Route files (`page.tsx`, `layout.tsx`) only compose feature exports, define `metadata`, and attach `<Suspense>` / error boundaries. Keep business logic in `src/features/` or `src/lib/`.
2. **Feature Isolation**: Code inside `src/features/<A>/` may import from `src/components/ui/` and `src/lib/`. Avoid reaching into another feature's internals—export its public API from `index.ts` when shared.
3. **Server-First Components**: Default to Server Components. Push `"use client"` down to the smallest interactive leaf component.
4. **Resilience Boundaries**: Production routes should include `loading.tsx`, `error.tsx`, `not-found.tsx`, and root `global-error.tsx` when implemented.
5. **No Premature Code**: Placeholders use `.gitkeep` until the corresponding feature or story is being implemented.

## 4. Security & Secrets Rules

1. **Never Expose Secrets to the Client**: `INTERNAL_API_KEY` and internal backend base URLs must remain server-only (never prefix with `NEXT_PUBLIC_`).
2. **BFF Proxy for Authenticated / SSE Calls**: Browser requests to internal services go through `src/app/api/**` Route Handlers, which attach `x-internal-api-key` on the server and **fail closed** (return HTTP 500) if `INTERNAL_API_KEY` is missing.
3. **Zero Committed Secrets**: Only commit `.env.example`. Keep `.env` and `.env.local` gitignored.
4. **Security Headers**: Maintain defensive headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) and `poweredByHeader: false` in `next.config.ts`.

## 5. TypeScript & Formatting Standards

- Strict TypeScript with zero unresolved errors; avoid `any`. Prefer explicit interfaces, generics, and discriminated unions.
- Follow root [.prettierrc](file:///.prettierrc) (`semi: true`, `singleQuote: false`, `tabWidth: 2`, `trailingComma: "es5"`, `printWidth: 100`).
- Use `@/*` path aliases for imports across `src/` directories; keep relative imports within the same feature slice.

## 6. Relevant Agent Skills

When implementing features in `frontendv2/`, load the applicable workspace skills in `.agents/skills/`:

- `nextjs-app-router-patterns` — App Router, Server Components, streaming, layouts
- `vercel-react-best-practices` — React and Next.js performance guidelines

## 7. Commands

Run from `frontendv2/`:

```bash
npm run dev        # Start Next.js dev server
npm run build      # Production build (Turbopack)
npm run start      # Start production server
npm run typecheck  # TypeScript check (tsc --noEmit)
```

> Note: `npm run lint` and `npm run format:check` are not yet configured in `frontendv2/package.json`. Add ESLint and Prettier before registering `frontendv2` in root `workspaces`.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
