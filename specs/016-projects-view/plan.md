# Implementation Plan: Projects View

**Spec**: [spec.md](spec.md) | **Jira**: [GL-72](https://the-three-devsketeers.atlassian.net/browse/GL-72)

## Summary

Add a `projects` workspace view with a filterable card list, backed by sample data, reusing the Ask AI new-thread path and `toSafeHttpsUrl`.

## Constitution Check

- I TDD: failing unit and e2e tests first. PASS
- II Worktree: provided by bot. PASS
- III Validation: no new external input; data is typed constants. PASS
- IV Commits: handled by bot. PASS
- V LocalStack: not applicable. PASS

## Structure

```text
frontendv2/src/features/portfolio-chat/portfolio-data.ts
frontendv2/src/features/portfolio-chat/components/{projects-view,sidebar-view-nav,portfolio-chat-workspace}.tsx
frontendv2/src/features/portfolio-chat/index.ts
frontendv2/tests/{unit/projects.test.ts,e2e/projects.spec.ts}
```
