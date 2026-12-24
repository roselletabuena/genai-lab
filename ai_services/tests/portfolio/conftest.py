"""Shared fixtures: a scripted FakeLLM and a client factory that needs no credentials."""

import json
from collections.abc import AsyncIterator, Callable, Sequence
from pathlib import Path
from typing import Any

import httpx
import pytest

from ai_services.portfolio.config import Settings
from ai_services.portfolio.main import create_app
from ai_services.portfolio.services.chat_stream import BLOCK_MARKER
from ai_services.portfolio.services.llm import ChatTurn, get_llm
from ai_services.portfolio.services.rate_limit import InMemoryLimitStore

_DATA: dict[str, Any] = json.loads(
    (
        Path(__file__).parents[2] / "src/ai_services/portfolio/services/portfolio_data.json"
    ).read_text(encoding="utf-8")
)

VALID_BLOCK: dict[str, Any] = {
    **_DATA["experienceMetrics"],
    "type": "impact_metrics",
    "id": "fake-impact-1",
}
CODE_BLOCK: dict[str, Any] = {**_DATA["codeSnippet"], "type": "code_snippet", "id": "fake-code-1"}


def reply_text(prose: str, blocks: list[Any], follow_ups: list[str]) -> str:
    """Build model output in the prose + block-section format."""
    tail = json.dumps({"blocks": blocks, "followUps": follow_ups})
    return f"{prose}\n{BLOCK_MARKER}\n{tail}"


class FakeLLM:
    """Scripted chat model. Counts calls and records what it was sent."""

    def __init__(
        self,
        output: str | None = None,
        *,
        fail_before_first: bool = False,
        fail_after_first: bool = False,
        chunk_size: int = 17,
    ) -> None:
        self.output = output
        self.fail_before_first = fail_before_first
        self.fail_after_first = fail_after_first
        self.chunk_size = chunk_size
        self.invoke_count = 0
        self.last_system = ""
        self.last_turns: list[ChatTurn] = []

    def _default_output(self) -> str:
        if "unrelated to Roselle's work" in self.last_system:
            return reply_text(
                "I can only help with Roselle's engineering work, so I will pass on that.",
                [],
                ["What has Roselle built on AWS?"],
            )
        return reply_text(
            "Roselle builds production AWS and GenAI systems.",
            [VALID_BLOCK],
            ["Tell me about your projects.", "What are your skills?"],
        )

    async def stream_text(self, system: str, turns: Sequence[ChatTurn]) -> AsyncIterator[str]:
        self.invoke_count += 1
        self.last_system = system
        self.last_turns = list(turns)
        if self.fail_before_first:
            raise RuntimeError("AccessDenied secret-detail")
        text = self.output if self.output is not None else self._default_output()
        for start in range(0, len(text), self.chunk_size):
            yield text[start : start + self.chunk_size]
            if self.fail_after_first:
                raise RuntimeError("boom secret-detail")


MakeClient = Callable[..., httpx.AsyncClient]


@pytest.fixture
def fake_llm() -> FakeLLM:
    return FakeLLM()


@pytest.fixture
def make_client(fake_llm: FakeLLM) -> MakeClient:
    """Client for an app whose `get_llm` is overridden (default: the `fake_llm` fixture)."""

    def factory(llm: FakeLLM | None = None, settings: Settings | None = None) -> httpx.AsyncClient:
        app = create_app(settings=settings, limit_store=InMemoryLimitStore())
        app.dependency_overrides[get_llm] = lambda: llm or fake_llm
        return httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://testserver"
        )

    return factory
