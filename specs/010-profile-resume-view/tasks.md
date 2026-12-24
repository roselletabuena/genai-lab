# Tasks: Profile & Resume View

**Input**: Design documents in `specs/010-profile-resume-view/`

Paths are relative to `frontendv2/`. Tests come first in each story (Constitution §I).

## Phase 1: Setup

- [X] T001 Confirm `npm test` and `npm run typecheck` pass before changes, using `package.json`

## Phase 3: User Story 1 - Browse the profile and resume (P1)

**Independent test**: Open Profile & Resume from the sidebar; verified content appears.

- [X] T002 [P] [US1] Add fixture profile (two roles, one skill group, one certification) in `tests/fixtures/portfolio-profile.ts`
- [X] T003 [US1] Write failing tests in `tests/unit/profile-resume.test.ts`: fixture profile renders name, bio, GitHub link (`target="_blank"`, `rel="noopener noreferrer"`), email, experience (first role expanded, second collapsed), skills, certifications; empty lists render no section or heading; only one of skills/certifications renders no empty heading; dataset email is `hello@roselle.dev`, has no `placeholder|mock|lorem|tbd|todo|xxx|*`, and every entry parses with the career schema
- [X] T004 [US1] Write failing e2e in `tests/e2e/profile-resume.spec.ts` (TC-1.5a-01): sidebar entry shows the view with no placeholder markers; `aria-current`; "Chat" restores conversation and draft; keyboard activation; collapsed sidebar; mobile drawer closes; no horizontal scroll at 375px
- [X] T005 [P] [US1] Create `PortfolioProfile` dataset (name, verified bio, `hello@roselle.dev`, `https://github.com/roselletabuena`, empty roles, skill groups, certifications) in `src/features/portfolio-chat/portfolio-data.ts`
- [X] T006 [P] [US1] Omit the groups grid and the Certifications part when empty in `src/features/portfolio-chat/components/blocks/skills-certs-block.tsx`
- [X] T007 [US1] Create the view (FR-002 to FR-005) in `src/features/portfolio-chat/components/profile-resume-view.tsx`
- [X] T008 [P] [US1] Create Chat / Profile & Resume entries, expanded and icon-only, in `src/features/portfolio-chat/components/sidebar-view-nav.tsx`
- [X] T009 [US1] Add view state, sidebar entries, header title and recent-chat return in `src/features/portfolio-chat/components/portfolio-chat-workspace.tsx`; export from `src/features/portfolio-chat/index.ts`

## Phase 4: User Story 2 - Copy the email address (P1)

**Independent test**: Select the email button and paste.

- [X] T010 [US2] Write failing tests (TC-1.5a-02) in `tests/unit/profile-resume.test.ts` (`copyToClipboard` writes the address; returns false when refused or unavailable) and `tests/e2e/profile-resume.spec.ts` ("Copied email" then reverts after about 2 s; refused copy shows "Copy failed" with the address still visible; a second click restarts the timer; leaving the view while confirming raises no page error)
- [X] T011 [US2] Implement `copyToClipboard` in `src/features/portfolio-chat/clipboard.ts`
- [X] T012 [US2] Implement the button with 2000 ms restartable timer, unmount cleanup and `role="status"` announcement in `src/features/portfolio-chat/components/copy-email-button.tsx`; use it in `components/profile-resume-view.tsx`

## Phase 5: User Story 3 - Ask AI about the experience (P2)

**Independent test**: Select the button; a new thread starts with the career question.

- [X] T013 [US3] Write failing e2e (TC-1.5a-03) in `tests/e2e/profile-resume.spec.ts`: new thread, one request with the career question, selected lens and empty `history`; earlier thread unchanged; double click sends once; unsent draft kept; a reply still streaming is stopped and does not leak into the new thread; failure shows the chat error
- [X] T014 [US3] Add `CAREER_OVERVIEW_PROMPT` in `src/features/portfolio-chat/lens-config.ts` and `clearActiveThread` in `src/features/portfolio-chat/hooks/use-chat-store.ts`
- [X] T015 [US3] Add the `newThread` submit option and wire "Ask AI about my experience" in `components/portfolio-chat-workspace.tsx` and `components/profile-resume-view.tsx`

## Phase 6: Polish

- [X] T016 Run `npm test`, `npm run typecheck`, `npm run build`, `npm run test:e2e` here, and `npm run verify`, `npm test`, `npm run graph:generate` and Prettier on `frontendv2/` at the repository root
- [X] T017 Check the view in light and dark themes at desktop and 375px widths

## Dependencies

US1 → US2 → US3 (US2 and US3 live on the US1 view). `[P]` tasks touch separate files.

## Implementation Strategy

US1 alone is a usable resume view; US2 and US3 add contact and the chat link.
