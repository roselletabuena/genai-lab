"""Adaptive UI block contract and emission guard tests (GL-64)."""

import json
import logging
from typing import Any
from unittest.mock import patch

import httpx
import pytest
from starlette.requests import Request

from ai_services.portfolio.blocks import validate_block
from ai_services.portfolio.main import create_app
from ai_services.portfolio.services.chat_stream import ReplyPlan

VALID_BLOCKS: list[dict[str, Any]] = [
    {
        "type": "impact_metrics",
        "id": "b1",
        "metrics": [{"label": "L", "value": "V", "detail": "D", "isPlaceholder": True}],
    },
    {
        "type": "experience_timeline",
        "id": "b2",
        "roles": [
            {
                "id": "r1",
                "role": "Engineer",
                "company": "C",
                "period": "P",
                "location": "L",
                "summary": "S",
                "highlights": ["H"],
                "technologies": ["T"],
            }
        ],
    },
    {
        "type": "project_cards",
        "id": "b3",
        "projects": [
            {
                "id": "p1",
                "name": "N",
                "tagline": "T",
                "description": "D",
                "category": "GenAI",
                "stack": ["S"],
                "status": "Active",
                "githubUrl": "https://github.com/example",
            }
        ],
    },
    {
        "type": "architecture_diagram",
        "id": "b4",
        "title": "T",
        "subtitle": "S",
        "nodes": [{"id": "n1", "label": "L", "sublabel": "S", "layer": "ai"}],
        "flowSteps": [{"step": 1, "title": "T", "detail": "D"}],
    },
    {
        "type": "tradeoff_matrix",
        "id": "b5",
        "title": "T",
        "chosenHeader": "C",
        "alternativeHeader": "A",
        "rows": [{"dimension": "D", "chosen": "C", "alternative": "A", "rationale": "R"}],
    },
    {
        "type": "skills_certs",
        "id": "b6",
        "groups": [{"category": "C", "items": [{"name": "N", "level": "Core"}]}],
        "certifications": [{"name": "N", "issuer": "I", "year": "Y", "badgeCode": "B"}],
    },
    {
        "type": "code_snippet",
        "id": "b7",
        "title": "T",
        "language": "python",
        "filename": "a.py",
        "code": "print(1)",
    },
]

MALFORMED_BLOCKS: list[Any] = [
    {"type": "unknown_block", "id": "x"},
    {"id": "x", "title": "no type"},
    {"type": "code_snippet", "id": "x", "title": "missing fields"},
    {**VALID_BLOCKS[6], "surprise": "extra"},
    {**VALID_BLOCKS[0], "metrics": []},
    {**VALID_BLOCKS[6], "code": ""},
    {**VALID_BLOCKS[6], "title": 5},
    "not a block",
]


@pytest.mark.parametrize("raw", VALID_BLOCKS, ids=lambda b: b["type"])
def test_valid_block_round_trips_with_client_field_names(raw: dict[str, Any]) -> None:
    block = validate_block(raw)

    assert block is not None
    assert block.model_dump(mode="json", by_alias=True, exclude_none=True) == raw


@pytest.mark.parametrize("raw", MALFORMED_BLOCKS)
def test_malformed_block_is_rejected(raw: Any) -> None:
    assert validate_block(raw) is None


def test_rejected_block_is_logged_without_its_content(caplog: pytest.LogCaptureFixture) -> None:
    caplog.set_level(logging.WARNING)

    validate_block({**VALID_BLOCKS[6], "title": 98765, "secret-key": "secret-value"})

    assert "code_snippet" in caplog.text
    assert "98765" not in caplog.text
    assert "secret" not in caplog.text


async def _post(plan: ReplyPlan) -> tuple[int, list[dict[str, Any]]]:
    transport = httpx.ASGITransport(app=create_app())
    with patch("ai_services.portfolio.routers.chat.plan_reply", return_value=plan):
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            response = await client.post(
                "/api/chat", json={"message": "Hello", "persona": "developer"}
            )
    frames = [json.loads(f[len("data: ") :]) for f in response.text.split("\n\n") if f]
    return response.status_code, frames


@pytest.mark.parametrize(
    ("blocks", "expected_ids"),
    [
        ((MALFORMED_BLOCKS[0], VALID_BLOCKS[6], MALFORMED_BLOCKS[2]), ["b7"]),
        ((MALFORMED_BLOCKS[0],), []),
    ],
)
async def test_stream_drops_bad_blocks_and_still_finishes(
    blocks: tuple[Any, ...], expected_ids: list[str]
) -> None:
    status, frames = await _post(ReplyPlan(chunks=("prose",), blocks=blocks, follow_ups=("Next?",)))

    assert status == 200
    assert [f["block"]["id"] for f in frames if f["type"] == "ui_block"] == expected_ids
    assert frames[0] == {"type": "text_delta", "delta": "prose"}
    assert frames[-2:] == [{"type": "follow_ups", "prompts": ["Next?"]}, {"type": "done"}]


async def test_disconnect_during_blocks_stops_quietly(caplog: pytest.LogCaptureFixture) -> None:
    caplog.set_level(logging.ERROR)
    calls = 0

    async def fake_is_disconnected(self: Request) -> bool:
        nonlocal calls
        calls += 1
        return calls >= 3

    plan = ReplyPlan(chunks=("prose",), blocks=tuple(VALID_BLOCKS), follow_ups=("Next?",))
    with patch.object(Request, "is_disconnected", fake_is_disconnected):
        _, frames = await _post(plan)

    assert [f["type"] for f in frames] == ["text_delta", "ui_block"]
    assert caplog.records == []
