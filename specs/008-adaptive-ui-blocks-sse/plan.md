# Implementation Plan: Adaptive UI Blocks in Portfolio Chat Replies

**Branch**: `feat/GL-64-adaptive-ui-blocks-sse` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

Extend the FastAPI `POST /api/chat` SSE stream with `ui_block` and `follow_ups` frames. A Pydantic v2 discriminated union defines the seven blocks, a deterministic planner picks prose, blocks, and prompts by topic and lens, and each block is validated just before emission.

## Technical Context

**Language/Version**: Python 3.12+ | **Dependencies**: FastAPI, Pydantic v2 (no new ones) | **Storage**: N/A | **Testing**: pytest, httpx ASGITransport | **Lint**: ruff | **Target**: `ai_services` portfolio service | **Constraints**: stateless; no network calls | **Scale**: one endpoint.

Knowledge graph: no `graph.json` exists in the fresh worktree; callers were traced by reading the small package (`routers/chat.py` is the only importer of `services/chat_stream.py`).

## Constitution Check

| Principle | Status |
| :-- | :-- |
| I. TDD at public seams | Pass: tests target `POST /api/chat` and `validate_block`, written first |
| II. Isolated worktree | Pass |
| III. Schema validation at boundaries | Pass: Pydantic v2 is the Python counterpart of the Zod rule, as established by GL-60 |
| IV. Atomic commits | Pass |
| V. LocalStack parity | N/A: no AWS resources |

## Project Structure

```text
ai_services/src/ai_services/portfolio/
├── blocks.py                 # NEW: seven block models, union, validate_block
├── schemas.py                # + UIBlockEvent, FollowUpsEvent
├── routers/chat.py           # emit ui_block and follow_ups
└── services/
    ├── portfolio_data.py     # NEW: curated block content (raw dicts)
    └── chat_stream.py        # topic detection, per-lens reply plan
ai_services/tests/portfolio/
├── test_blocks.py            # NEW
└── test_chat.py              # extended
```

## Complexity Tracking

None.
