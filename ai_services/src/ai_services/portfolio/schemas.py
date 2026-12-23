"""Pydantic v2 request and SSE event contracts for the portfolio chat API."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field, field_validator

from ai_services.portfolio.blocks import UIBlock

Persona = Literal["recruiter", "developer", "client"]
MessageRole = Literal["user", "assistant"]


def _strip_text(value: object) -> object:
    if isinstance(value, str):
        return value.strip()
    return value


class ChatMessage(BaseModel):
    """A single prior conversation turn supplied by the client."""

    role: MessageRole
    content: str = Field(..., min_length=1, max_length=1000)

    @field_validator("content", mode="before")
    @classmethod
    def strip_content(cls, value: object) -> object:
        return _strip_text(value)


class ChatRequest(BaseModel):
    """Stateless request payload for `POST /api/chat`."""

    message: str = Field(..., min_length=1, max_length=1000)
    persona: Persona
    history: list[ChatMessage] = Field(default_factory=list, max_length=20)

    @field_validator("message", mode="before")
    @classmethod
    def strip_message(cls, value: object) -> object:
        return _strip_text(value)


class TextDeltaEvent(BaseModel):
    """Incremental text chunk emitted during SSE streaming."""

    type: Literal["text_delta"] = "text_delta"
    delta: str = Field(..., min_length=1)


class UIBlockEvent(BaseModel):
    """One validated Adaptive UI block."""

    type: Literal["ui_block"] = "ui_block"
    block: UIBlock


class FollowUpsEvent(BaseModel):
    """Suggested next prompts, sent once before `done`."""

    type: Literal["follow_ups"] = "follow_ups"
    prompts: list[Annotated[str, Field(min_length=1)]] = Field(..., min_length=1, max_length=4)


class DoneEvent(BaseModel):
    """Terminal marker indicating normal stream completion."""

    type: Literal["done"] = "done"


class ErrorEvent(BaseModel):
    """Terminal marker emitted when streaming fails after headers are sent."""

    type: Literal["error"] = "error"
    message: str = Field(..., min_length=1)


StreamEvent = Annotated[
    TextDeltaEvent | UIBlockEvent | FollowUpsEvent | DoneEvent | ErrorEvent,
    Field(discriminator="type"),
]


class HealthResponse(BaseModel):
    """Readiness probe payload returned by `GET /health`."""

    status: Literal["ok"] = "ok"
