# Quickstart Validation Guide: Persist & Restore Recent Chats in `localStorage`

**Feature**: `007-persist-recent-chats` | **Jira**: [GL-63](https://the-three-devsketeers.atlassian.net/browse/GL-63) | **Date**: 2026-12-24

## Prerequisites

- Node.js 20+ installed
- `frontendv2/` dependencies installed, including `zod@^4.3.6` installed with `--no-workspaces`:
  ```bash
  cd frontendv2
  npm install --no-workspaces zod@^4.3.6
  ```
- Upstream chat streaming UI (`GL-69`) available in `frontendv2/src/features/portfolio-chat/` (or Playwright SSE route mocking for `POST /api/chat`)

## 1. Run Typecheck & Unit Tests (`TC-1.3a-02`, `TC-1.3a-03`, `TC-1.3a-04`)

From `frontendv2/`:

```bash
cd frontendv2
npm run typecheck
npm test
```

**Expected outcome**:

- `tsc --noEmit` exits `0` with zero type errors.
- Unit tests (`tests/unit/chat-store.test.ts`) pass and verify:
  - **`TC-1.3a-02` (Corrupted / unsupported storage recovery)**: Seeding `"roselle-chat-store"` with malformed JSON (`"{bad"`), unsupported version (`{"version": 99}`), or invalid thread entries returns `{ version: 1, threads: [] }` cleanly with zero thrown errors; throwing `Storage` implementations (`SecurityError` / `QuotaExceededError`) degrade gracefully without crashing.
  - **`TC-1.3a-03` (20-thread cap & transient stripping)**: With 20 threads stored, saving a 21st thread keeps stored count at `20`, evicts the oldest thread by `updatedAt`, and strips `isStreaming` and `error` from all serialized threads and messages.
  - **`TC-1.3a-04` (Stateless 8-message window)**: Given an active thread with 12 completed messages, `buildOutgoingHistory` for the 13th message produces `history.length === 8` containing messages `5..12` in chronological order, excluding transient error/streaming placeholders and clamping per-turn content to `<= 1000` chars.
  - **Clarifications Q1 & Q2**: Thread `persona` (`"recruiter" | "developer" | "client"`) round-trips cleanly (defaulting to `"recruiter"`), stopped partial replies with non-empty text persist cleanly in idle state, and failed zero-reply turns are omitted.

## 2. Run End-to-End & Integration Tests (`TC-1.3a-01`)

From `frontendv2/`:

```bash
npm run dev
# In a second terminal (or via Playwright webServer config):
npm run test:e2e -- tests/e2e/recent-chats.spec.ts
```

| Test Case              | Scenario Verified                                                                 | Expected Result                                                                                                                                                                                                            |
| :--------------------- | :-------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TC-1.3a-01`           | Complete 1 chat turn, reload page, click thread in **Recent chats**               | Reload opens on fresh empty chat canvas (Clarification Q3) with saved thread listed under **Recent chats**; clicking the thread restores all user and assistant messages and its saved exploration lens (Clarification Q1) |
| `TC-1.3a-02` (UI)      | Seed `localStorage.setItem("roselle-chat-store", "{bad")` before `page.goto("/")` | Workspace renders cleanly with `0` threads (`recent-chats-empty`) and zero uncaught page/console errors                                                                                                                    |
| `TC-1.3a-04` (Network) | Restore a 12-message thread and submit a 13th question                            | Intercepted `POST /api/chat` body has `history.length === 8` (messages 5–12) while canvas displays all 13+ messages                                                                                                        |
| Mobile drawer restore  | At `390×844`, open mobile drawer and tap a saved thread                           | Full conversation restores in main canvas and mobile drawer closes automatically (`FR-008`)                                                                                                                                |

## 3. Manual Keyboard & Theme Smoke Check

1. **Keyboard Navigation (`1280×800`)**: Complete two conversations, reload, press `Tab` into **Recent chats**, activate a thread with `Enter` or `Space`, and confirm `aria-current="true"` styling and high-contrast `:focus-visible` rings in both Light and Dark Graphite Monochrome themes.
2. **Collapsed Rail (`60px`)**: Collapse the desktop sidebar and confirm **Recent chats** rows hide cleanly without horizontal overflow, then expand back to `264px` and confirm all saved threads reappear intact.

See [data-model.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/data-model.md) and [contracts/chat-store.md](file:///c:/Users/ADMIN/workspace/genai-lab/specs/007-persist-recent-chats/contracts/chat-store.md) for schema definitions and DOM contracts.
