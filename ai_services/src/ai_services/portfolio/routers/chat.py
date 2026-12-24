"""SSE streaming chat endpoint (`POST /api/chat`)."""

import asyncio
import logging
import time
from collections.abc import AsyncIterator
from typing import Any

from fastapi import APIRouter, Depends, Request
from fastapi.responses import StreamingResponse

from ai_services.portfolio.schemas import (
    ChatRequest,
    DoneEvent,
    ErrorEvent,
    StreamEvent,
)
from ai_services.portfolio.services.chat_graph import chat_graph
from ai_services.portfolio.services.llm import ChatLLM, LLMUnavailable, get_llm
from ai_services.portfolio.services.rate_limit import enforce_limits

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["chat"])

SSE_HEADERS: dict[str, str] = {
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


def _format_sse_event(event: StreamEvent) -> str:
    return f"data: {event.model_dump_json(by_alias=True, exclude_none=True)}\n\n"


@router.post("/chat", dependencies=[Depends(enforce_limits)])
async def chat_stream(
    payload: ChatRequest,
    request: Request,
    llm: ChatLLM = Depends(get_llm),  # noqa: B008
) -> StreamingResponse:
    """Run the grounded workflow and stream text, UI blocks, and follow-ups."""
    started = time.perf_counter()
    events: AsyncIterator[Any] = chat_graph.astream(
        {
            "message": payload.message,
            "persona": payload.persona,
            "history": payload.history,
        },
        config={"configurable": {"llm": llm}},
        stream_mode="custom",
    )

    # Wait for the first event so a failure before the first token becomes a 503.
    try:
        first = await anext(events)
    except Exception as exc:
        await events.aclose()  # type: ignore[attr-defined]
        logger.warning("Chat model failed before the first token (%s).", type(exc).__name__)
        raise LLMUnavailable from exc
    logger.info(
        "chat ttft_ms=%d persona=%s", round((time.perf_counter() - started) * 1000), payload.persona
    )

    async def event_generator() -> AsyncIterator[str]:
        try:
            event = first
            while True:
                if await request.is_disconnected():
                    return
                yield _format_sse_event(event)
                try:
                    event = await anext(events)
                except StopAsyncIteration:
                    break
            if await request.is_disconnected():
                return
        except (asyncio.CancelledError, GeneratorExit):
            return
        except Exception as exc:
            logger.warning("Chat stream failed after the first token (%s).", type(exc).__name__)
            yield _format_sse_event(
                ErrorEvent(message="Stream interrupted due to an internal error.")
            )
            return
        finally:
            await events.aclose()  # type: ignore[attr-defined]

        yield _format_sse_event(DoneEvent())

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers=SSE_HEADERS,
    )
