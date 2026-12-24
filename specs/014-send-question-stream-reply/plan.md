# Implementation Plan: Send a Question and Stream a Reply

**Spec**: [spec.md](spec.md) | **Jira**: GL-69

## Summary

Extend the existing frontendv2 chat path: new `chat-client.ts`, a frame reader in `chat-stream.ts`, a textarea composer, `CopyReplyButton`, `FollowUpChips`, and `NEXT_PUBLIC_API_BASE_URL`.

## Constitution Check

- TDD at public seams: unit tests on `streamChat`/`readChatStream` with only `fetch` stubbed; Playwright for the UI. PASS
- Strict schema validation: blocks still validated by `parseCareerBlock`; frames decoded defensively. PASS
- Worktree, atomic commits: handled by the bot. PASS
- LocalStack parity: not applicable (frontend only).

## Structure

`frontendv2/src/features/portfolio-chat/{chat-client.ts,chat-stream.ts,components/{portfolio-chat-workspace,copy-reply-button,follow-up-chips}.tsx}`, `frontendv2/.env.example`, tests in `frontendv2/tests/{unit/chat-client.test.ts,unit/chat-stream.test.ts,e2e/chat-streaming.spec.ts}`.
