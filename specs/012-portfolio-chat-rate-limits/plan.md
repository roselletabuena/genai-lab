# Implementation Plan: Per-Visitor Rate Limits and Daily Request Cap

**Branch**: `bot/GL-73-1-6b-be-portfolio-enforce-per-visitor-ra` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

Add a `LimitStore` seam (in-memory and DynamoDB), an `enforce_limits` route dependency declared before `get_llm`, and handlers that return 429/503 JSON through CORS.

## Technical Context

Python 3.12, FastAPI, boto3 (already a dependency). Tests: pytest with the existing `FakeLLM` and an in-memory store; the DynamoDB store is tested with a stub client (external boundary only).

## Constitution Check

| Principle | Status |
| :-- | :-- |
| I. TDD at public seams | Pass: tests go through `POST /api/chat` |
| II. Isolated worktree | Pass |
| III. Schema validation | Pass: structured 429/503 bodies, settings validated |
| IV. Atomic commits | Pass |
| V. LocalStack parity | Partial: table definition deferred to infra story (bot may not edit `infra/`) |

## Structure

```text
ai_services/src/ai_services/portfolio/
├── config.py                 # + limit settings
├── main.py                   # + store wiring, RateLimitExceeded handler, expose Retry-After
├── routers/chat.py           # + enforce_limits dependency before get_llm
└── services/rate_limit.py    # NEW: store protocol, in-memory + DynamoDB stores, enforce_limits
ai_services/tests/portfolio/test_rate_limit.py   # NEW
```
