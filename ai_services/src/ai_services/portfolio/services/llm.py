"""Chat-model client for the portfolio workflow (Claude on Amazon Bedrock).

Credentials come from the standard AWS chain (the Lambda role in production);
there is no API key setting. The Bedrock client is built lazily so the app starts
and `/health` works without credentials.
"""

import logging
from collections.abc import AsyncIterator, Sequence
from typing import Any, Protocol

import boto3
from fastapi import Request

from ai_services.portfolio.config import Settings

logger = logging.getLogger(__name__)

# (role, content) pairs; roles are "user" or "assistant".
ChatTurn = tuple[str, str]


class LLMUnavailable(Exception):  # noqa: N818 - public name fixed by the epic contract
    """The model cannot be used (no credentials, or rejected before the first token)."""


class ChatLLM(Protocol):
    """What the graph needs from a model: stream text for a system prompt and turns."""

    invoke_count: int

    def stream_text(self, system: str, turns: Sequence[ChatTurn]) -> AsyncIterator[str]: ...


def _resolve_credentials() -> object | None:
    """Return the boto3 default-chain credentials, or `None` when none resolve."""
    return boto3.Session().get_credentials()


def build_bedrock_model(settings: Settings) -> Any:
    """Build the Bedrock Converse chat model: thinking off, no sampling parameters."""
    from langchain_aws import ChatBedrockConverse

    return ChatBedrockConverse(
        model=settings.bedrock_model_id,
        region_name=settings.aws_region,
        max_tokens=settings.llm_max_output_tokens,
        additional_model_request_fields={"thinking": {"type": "disabled"}},
    )


def _chunk_text(content: object) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            part.get("text", "")
            for part in content
            if isinstance(part, dict) and part.get("type") == "text"
        )
    return ""


class BedrockChatLLM:
    """`ChatLLM` backed by `ChatBedrockConverse`."""

    def __init__(self, model: Any) -> None:
        self._model = model
        self.invoke_count = 0

    async def stream_text(self, system: str, turns: Sequence[ChatTurn]) -> AsyncIterator[str]:
        from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

        messages: list[Any] = [SystemMessage(content=system)]
        messages.extend(
            HumanMessage(content=text) if role == "user" else AIMessage(content=text)
            for role, text in turns
        )
        self.invoke_count += 1
        async for chunk in self._model.astream(messages):
            text = _chunk_text(chunk.content)
            if text:
                yield text


def get_llm(request: Request) -> ChatLLM:
    """FastAPI dependency: the model client, or `LLMUnavailable` when credentials are missing."""
    settings: Settings = request.app.state.settings
    if _resolve_credentials() is None:
        logger.warning("No AWS credentials resolved; chat model unavailable.")
        raise LLMUnavailable
    try:
        return BedrockChatLLM(build_bedrock_model(settings))
    except Exception as exc:
        logger.warning("Could not build the chat model (%s).", type(exc).__name__)
        raise LLMUnavailable from exc
