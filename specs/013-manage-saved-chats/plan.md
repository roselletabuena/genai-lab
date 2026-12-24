# Implementation Plan: Manage Saved Chats

**Spec**: [spec.md](spec.md) | **Jira**: GL-70

## Summary

Add delete and clear helpers to the chat store, expose them from `useChatStore`, add a New chat button, per-row delete and Clear history to the sidebar, and a discard-aware active request in the workspace.

## Constitution Check

- I TDD at public seams: unit tests on store exports, Playwright on DOM and storage. Pass.
- III Validation: no new inputs; the storage envelope schema is unchanged. Pass.
- II, IV, V: not affected.

## Structure

`frontendv2/src/features/portfolio-chat/{chat-store.ts, hooks/use-chat-store.ts, components/{recent-chats-list,new-chat-button,portfolio-chat-workspace}.tsx}`; tests in `frontendv2/tests/{unit/chat-store.test.ts,e2e/recent-chats.spec.ts}`.
