"""Adaptive UI block contract and emission guard tests (GL-64)."""

import logging
from typing import Any

import pytest

from ai_services.portfolio.blocks import validate_block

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
