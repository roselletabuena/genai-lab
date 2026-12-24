# Implementation Plan: Grounded Live AI Replies per Lens

**Branch**: `bot/GL-67-1-6a-be-portfolio-run-grounded-2-node-la` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the deterministic planner with a two-node LangGraph workflow (`route_and_retrieve` then `stream_response_with_blocks`) that streams a grounded Claude reply from Amazon Bedrock, validates blocks, and fails closed with 503 when the model is unavailable.

## Technical Context

Python 3.12, FastAPI, Pydantic v2, new dependencies `langgraph`, `langchain-aws`, `boto3`. Tests: pytest with a `FakeLLM` (no network, no credentials). Knowledge graph: not present in the worktree; `routers/chat.py` is the only importer of `services/chat_stream.py`.

## Constitution Check

| Principle | Status |
| :-- | :-- |
| I. TDD at public seams | Pass: tests use `POST /api/chat` and the graph's routing seam; only the Bedrock client is faked |
| II. Isolated worktree | Pass |
| III. Schema validation | Pass: request models unchanged; model output validated with `validate_block` |
| IV. Atomic commits | Pass |
| V. LocalStack parity | N/A: Bedrock is faked in tests, no new resources |

## Structure

```text
ai_services/src/ai_services/portfolio/
├── config.py                  # + model id, output cap, region
├── main.py                    # + LLMUnavailable handler
├── routers/chat.py            # get_llm dependency, first-event wait, SSE
└── services/
    ├── llm.py                 # NEW: LLMUnavailable, get_llm, Bedrock client
    ├── chat_graph.py          # NEW: StateGraph, routing, prompts
    └── chat_stream.py         # reply parser (replaces planner)
ai_services/tests/portfolio/   # conftest.py (FakeLLM), test_chat.py, test_chat_graph.py
```
