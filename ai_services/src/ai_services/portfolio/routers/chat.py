"""SSE streaming chat endpoint (`POST /api/chat`)."""

import asyncio
import logging
from collections.abc import AsyncIterator

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from ai_services.portfolio.blocks import validate_block
from ai_services.portfolio.schemas import (
    ChatRequest,
    DoneEvent,
    ErrorEvent,
    FollowUpsEvent,
    StreamEvent,
    TextDeltaEvent,
    UIBlockEvent,
)
from ai_services.portfolio.services.chat_stream import iter_reply_chunks, plan_reply

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["chat"])

SSE_HEADERS: dict[str, str] = {
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",
}


def _format_sse_event(event: StreamEvent) -> str:
    return f"data: {event.model_dump_json(by_alias=True, exclude_none=True)}\n\n"


@router.post("/chat")
async def chat_stream(payload: ChatRequest, request: Request) -> StreamingResponse:
    """Validate a stateless chat request and stream text, UI blocks, and follow-ups."""
    settings = getattr(request.app.state, "settings", None)
    chunk_delay = settings.stream_chunk_delay_seconds if settings is not None else 0.0

    async def event_generator() -> AsyncIterator[str]:
        try:
            plan = plan_reply(payload)
            async for delta in iter_reply_chunks(plan, chunk_delay_seconds=chunk_delay):
                if await request.is_disconnected():
                    return
                if not delta:
                    continue
                yield _format_sse_event(TextDeltaEvent(delta=delta))

            for raw_block in plan.blocks:
                if await request.is_disconnected():
                    return
                block = validate_block(raw_block)
                if block is not None:
                    yield _format_sse_event(UIBlockEvent(block=block))

            if await request.is_disconnected():
                return
            yield _format_sse_event(FollowUpsEvent(prompts=list(plan.follow_ups)))
        except (asyncio.CancelledError, GeneratorExit):
            return
        except Exception:
            logger.exception("Unexpected error while streaming chat response.")
            yield _format_sse_event(
                ErrorEvent(message="Stream interrupted due to an internal error.")
            )
            return

        yield _format_sse_event(DoneEvent())

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers=SSE_HEADERS,
    )
