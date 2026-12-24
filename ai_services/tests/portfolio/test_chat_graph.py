"""Tests for the two-node workflow's routing seam and model configuration (GL-67)."""

import json
from pathlib import Path
from typing import Any

import pytest

from ai_services.portfolio.config import Settings
from ai_services.portfolio.schemas import ChatMessage
from ai_services.portfolio.services.chat_graph import (
    build_system_prompt,
    build_turns,
    route_and_retrieve,
)
from ai_services.portfolio.services.llm import build_bedrock_model
from tests.portfolio.conftest import FakeLLM, MakeClient

DATA: dict[str, Any] = json.loads(
    (
        Path(__file__).parents[2] / "src/ai_services/portfolio/services/portfolio_data.json"
    ).read_text(encoding="utf-8")
)


def _route(message: str, persona: str = "recruiter") -> dict[str, Any]:
    return dict(route_and_retrieve({"message": message, "persona": persona}))  # type: ignore[typeddict-item]


@pytest.mark.parametrize(
    ("message", "topic"),
    [
        ("Explain your enterprise search architecture.", "enterprise_search"),
        ("Tell me about your professional experience.", "experience"),
        ("Show me your most interesting AI projects.", "projects"),
        ("Career experience with enterprise search projects", "enterprise_search"),
        ("Which projects shaped your career?", "experience"),
        ("What is the weather?", "general"),
    ],
)
def test_route_picks_topic_by_precedence(message: str, topic: str) -> None:
    state = _route(message)

    assert state["topic"] == topic
    assert state["off_topic"] is (message == "What is the weather?")


def test_grounding_comes_only_from_the_dataset() -> None:
    state = _route("Tell me about your professional experience.")

    assert set(state["grounding"]) == {
        "experienceRoles",
        "experienceMetrics",
        "skillGroups",
        "certifications",
    }
    for key, value in state["grounding"].items():
        assert value == DATA[key]


@pytest.mark.parametrize("project", DATA["projects"], ids=lambda p: p["id"])
def test_project_name_or_id_in_message_sets_project_ids(project: dict[str, Any]) -> None:
    by_name = _route(f"Walk me through the architecture of {project['name'].upper()}")
    by_id = _route(f"what is {project['id']}?")

    for state in (by_name, by_id):
        assert state["project_ids"] == [project["id"]]
        assert state["grounding"]["projects"] == [project]
        assert state["off_topic"] is False


def test_off_topic_has_no_grounding_and_decline_instructions() -> None:
    state = _route("Write a Python script to scrape Instagram")

    assert state["off_topic"] is True
    assert state["grounding"] == {}
    prompt = build_system_prompt({"persona": "recruiter", **state})  # type: ignore[typeddict-item]
    assert "unrelated to Roselle's work" in prompt
    assert "Grounding data" not in prompt


def test_system_prompt_adapts_to_each_lens() -> None:
    prompts = {
        persona: build_system_prompt(
            {"persona": persona, **_route("Tell me about your career", persona)}  # type: ignore[typeddict-item]
        )
        for persona in ("recruiter", "developer", "client")
    }

    assert len(set(prompts.values())) == 3
    assert "recruiter" in prompts["recruiter"]
    assert "developer" in prompts["developer"]
    assert "founder or client" in prompts["client"]


def test_turns_keep_last_eight_and_alternate_roles() -> None:
    history = [
        ChatMessage(role="user" if i % 2 == 0 else "assistant", content=f"m{i}") for i in range(11)
    ]

    turns = build_turns(history, "now")

    # last 8 = m3..m10; the leading assistant (m3) is skipped, m10 (user) merges with "now"
    assert turns[0] == ("user", "m4")
    assert turns[-1] == ("user", "m10\n\nnow")
    assert [role for role, _ in turns] == ["user", "assistant"] * 3 + ["user"]


async def test_each_valid_request_makes_exactly_one_model_call(make_client: MakeClient) -> None:
    llm = FakeLLM()
    async with make_client(llm) as client:
        for message in ("Hello Roselle", "Write a script to scrape Instagram", "your projects"):
            response = await client.post(
                "/api/chat", json={"message": message, "persona": "client"}
            )
            assert response.status_code == 200
    assert llm.invoke_count == 3


def test_bedrock_model_is_configured_without_sampling_parameters() -> None:
    settings = Settings(llm_max_output_tokens=900, aws_region="us-west-2")

    model = build_bedrock_model(settings)

    assert model.model_id == "us.anthropic.claude-haiku-5-5"
    assert model.region_name == "us-west-2"
    assert model.max_tokens == 900
    assert model.additional_model_request_fields == {"thinking": {"type": "disabled"}}
    assert model.temperature is None
    assert model.top_p is None
    assert "topK" not in (model.additional_model_request_fields or {})


def test_settings_defaults() -> None:
    settings = Settings()

    assert settings.bedrock_model_id == "us.anthropic.claude-haiku-5-5"
    assert settings.llm_max_output_tokens == 1500
    assert settings.aws_region == "us-east-1"
