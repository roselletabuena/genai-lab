"""Deterministic persona-specific reply streamer for the portfolio chat API.

This module is the single seam where future LangGraph / LLM orchestration
(`1.6 BE`) will replace the stub generator without changing FastAPI routing,
Pydantic validation, or SSE framing.
"""

import asyncio
from collections.abc import AsyncIterator

from ai_services.portfolio.schemas import ChatRequest, Persona

_PERSONA_STUB_CHUNKS: dict[Persona, tuple[str, ...]] = {
    "recruiter": (
        "Here is a concise recruiter-focused summary: ",
        "Roselle designs and delivers production AWS cloud architectures, ",
        "full-stack TypeScript/Python services, and reliable AI systems.",
    ),
    "developer": (
        "Here is a developer-focused walkthrough: ",
        "Roselle builds serverless AWS systems using Lambda, DynamoDB, S3, and Bedrock, ",
        "backed by typed FastAPI and Fastify APIs with automated test gates.",
    ),
    "client": (
        "Here is a founder/client-focused overview: ",
        "Roselle turns complex engineering ideas into shipped, maintainable products ",
        "with pragmatic architecture, clear milestones, and measurable outcomes.",
    ),
}


async def iter_reply_chunks(
    request: ChatRequest,
    chunk_delay_seconds: float = 0.0,
) -> AsyncIterator[str]:
    """Yield incremental text chunks tailored to the requested persona."""
    chunks = _PERSONA_STUB_CHUNKS[request.persona]
    for chunk in chunks:
        if chunk_delay_seconds > 0:
            await asyncio.sleep(chunk_delay_seconds)
        yield chunk
