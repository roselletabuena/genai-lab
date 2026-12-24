# Implementation Plan: Profile & Resume View

**Branch**: `feat/GL-66-profile-resume-view` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

Add a second view to the `frontendv2` workspace. The sidebar gets "Chat" and "Profile & Resume"
entries; the profile view reads one typed dataset, reuses the GL-65 career block components, copies
the email address, and starts a fresh chat thread with the career-overview question.

## Technical Context

**Language/Version**: TypeScript (strict), React 19, Next.js 16 App Router

**Primary Dependencies**: Tailwind CSS v4, lucide-react, zod 4 (all already installed; none added)

**Storage**: Existing browser-local chat store; no schema change. Profile data is a source file.

**Testing**: `node --test` with tsx and `react-dom/server` (unit), Playwright (e2e)

**Target Platform**: Modern browsers, 375px and up

**Project Type**: Web application, frontend only

**Performance Goals**: View switching is client-side with no request

**Constraints**: No placeholder content; no new route; `/api/chat` belongs to GL-69

**Scale/Scope**: One view, three new components, one dataset

## Constitution Check

| Principle | Status | Evidence |
| --- | --- | --- |
| I. TDD at public seams | Pass | Failing unit and e2e tests precede each story; only the browser clipboard and `/api/chat` are faked |
| II. Isolated worktree | Pass | `.worktrees/GL-66-profile-resume-view` off `origin/main` |
| III. Boundary validation | Pass | No new external input; a test validates dataset entries with the existing zod career schema |
| IV. Atomic commits | Pass | Docs, then each story as a logic commit followed by its test commit |
| V. LocalStack parity | N/A | No cloud resources |

Post-design re-check: unchanged.

## Project Structure

```text
frontendv2/
├── src/features/portfolio-chat/
│   ├── portfolio-data.ts                 # new: owner-maintained dataset (the ticket's portfolioData.ts)
│   ├── clipboard.ts                      # new: copyToClipboard
│   ├── lens-config.ts                    # + CAREER_OVERVIEW_PROMPT
│   ├── index.ts                          # + exports
│   ├── hooks/use-chat-store.ts           # + clearActiveThread
│   └── components/
│       ├── profile-resume-view.tsx       # new
│       ├── copy-email-button.tsx         # new
│       ├── sidebar-view-nav.tsx          # new
│       ├── portfolio-chat-workspace.tsx  # view state, new-thread submit
│       └── blocks/skills-certs-block.tsx # omit empty parts
└── tests/
    ├── unit/profile-resume.test.ts       # new
    ├── e2e/profile-resume.spec.ts        # new
    └── fixtures/portfolio-profile.ts     # new
```

**Structure Decision**: Stays inside the `portfolio-chat` slice. The view reuses that slice's block
components and is rendered by its workspace; a separate slice would create an import cycle.
