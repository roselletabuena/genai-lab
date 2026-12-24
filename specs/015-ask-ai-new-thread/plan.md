# Implementation Plan: Ask AI Starts a New Thread

**Spec**: [spec.md](spec.md) | **Jira**: GL-70

## Summary

Add a `startThreadWithPrompt` helper to the portfolio chat workspace and route Ask AI through it. Behaviour is unchanged for visitors except that the entry point is now shared.

## Constitution Check

- TDD at public seams: existing Playwright Ask AI scenarios. PASS
- Strict schema validation: no schema change. PASS
- Worktree, atomic commits: handled by the bot. PASS
- LocalStack parity: not applicable (frontend only).

## Structure

`frontendv2/src/features/portfolio-chat/components/portfolio-chat-workspace.tsx`; tests in `frontendv2/tests/e2e/profile-resume.spec.ts`.
