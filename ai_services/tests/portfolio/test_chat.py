"""Integration and validation tests for POST /api/chat (GL-60, GL-64, GL-67)."""

import json
import logging
from typing import Any
from unittest.mock import patch

import pytest
from starlette.requests import Request

from ai_services.portfolio.config import Settings
from ai_services.portfolio.services import llm as llm_module
from tests.portfolio.conftest import (
    CODE_BLOCK,
    VALID_BLOCK,
    FakeLLM,
    MakeClient,
    reply_text,
)


def _parse_sse_frames(raw_body: str) -> list[dict[str, Any]]:
    frames: list[dict[str, Any]] = []
    for block in raw_body.split("\n\n"):
        line = block.strip()
        if not line:
            continue
        assert line.startswith("data: "), f"Unexpected SSE frame: {line!r}"
        payload = json.loads(line[len("data: ") :])
        frames.append(payload)
    return frames


# ---------------------------------------------------------------------------
# Scenario 1: grounded streaming per lens (TC-1.6aBE-01)
# ---------------------------------------------------------------------------

PERSONAS = ("recruiter", "developer", "client")


async def _ask(
    make_client: MakeClient,
    message: str = "Tell me about your projects.",
    persona: str = "developer",
    llm: FakeLLM | None = None,
    history: list[dict[str, str]] | None = None,
) -> list[dict[str, Any]]:
    async with make_client(llm) as client:
        response = await client.post(
            "/api/chat",
            json={"message": message, "persona": persona, "history": history or []},
        )
    assert response.status_code == 200
    return _parse_sse_frames(response.text)


@pytest.mark.parametrize("persona", PERSONAS)
async def test_stream_orders_frames_for_each_lens(
    make_client: MakeClient, fake_llm: FakeLLM, persona: str
) -> None:
    frames = await _ask(make_client, persona=persona)

    types = [frame["type"] for frame in frames]
    text_count = types.count("text_delta")
    assert text_count >= 1
    assert types == ["text_delta"] * text_count + ["ui_block", "follow_ups", "done"]
    assert "".join(f["delta"] for f in frames if f["type"] == "text_delta") == (
        "Roselle builds production AWS and GenAI systems."
    )
    block = frames[text_count]["block"]
    assert block["type"] == "impact_metrics"
    assert block["id"] == VALID_BLOCK["id"]
    assert frames[-2]["prompts"] == ["Tell me about your projects.", "What are your skills?"]
    assert fake_llm.invoke_count == 1


async def test_sse_headers(make_client: MakeClient) -> None:
    async with make_client() as client:
        async with client.stream(
            "POST", "/api/chat", json={"message": "hi roselle", "persona": "client"}
        ) as response:
            assert response.status_code == 200
            assert response.headers["content-type"].startswith("text/event-stream")
            assert response.headers["cache-control"] == "no-cache"
            assert response.headers["x-accel-buffering"] == "no"
            await response.aread()


async def test_chat_accepts_history_up_to_20_turns_and_sends_last_8(
    make_client: MakeClient, fake_llm: FakeLLM
) -> None:
    history = [
        {"role": "user" if i % 2 == 0 else "assistant", "content": f"Turn {i}"} for i in range(20)
    ]
    frames = await _ask(make_client, message="a" * 1000, history=history)

    assert frames[-1] == {"type": "done"}
    sent = [text for _role, text in fake_llm.last_turns]
    assert sent[:-1] == [f"Turn {i}" for i in range(12, 20)]
    assert sent[-1] == "a" * 1000


async def test_reply_without_block_section_still_ends_with_follow_ups_and_done(
    make_client: MakeClient,
) -> None:
    frames = await _ask(make_client, llm=FakeLLM("Just prose, no blocks."))

    assert [f["type"] for f in frames if f["type"] != "text_delta"] == ["follow_ups", "done"]
    assert 1 <= len(frames[-2]["prompts"]) <= 4


async def test_unusable_follow_ups_are_replaced_and_capped(make_client: MakeClient) -> None:
    capped = FakeLLM(reply_text("Prose.", [], [f"Q{i}?" for i in range(6)]))
    empty = FakeLLM(reply_text("Prose.", [], ["  ", 3]))

    assert (await _ask(make_client, llm=capped))[-2]["prompts"] == ["Q0?", "Q1?", "Q2?", "Q3?"]
    assert len((await _ask(make_client, llm=empty))[-2]["prompts"]) >= 1


async def test_block_marker_split_across_chunks_is_not_sent_as_text(
    make_client: MakeClient,
) -> None:
    frames = await _ask(
        make_client, llm=FakeLLM(reply_text("Hello there.", [VALID_BLOCK], ["Next?"]), chunk_size=3)
    )

    text = "".join(f["delta"] for f in frames if f["type"] == "text_delta")
    assert text == "Hello there."
    assert "<" not in text
    assert sum(1 for f in frames if f["type"] == "ui_block") == 1


@pytest.mark.parametrize(
    "origin",
    ["https://roselle.dev", "https://www.roselle.dev", "http://localhost:3000"],
)
async def test_cors_preflight_allows_configured_origins(
    make_client: MakeClient, origin: str
) -> None:
    async with make_client() as client:
        response = await client.options(
            "/api/chat",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            },
        )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin


async def test_cors_preflight_rejects_unlisted_origin(make_client: MakeClient) -> None:
    async with make_client() as client:
        response = await client.options(
            "/api/chat",
            headers={
                "Origin": "https://evil.example.com",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            },
        )

    assert "access-control-allow-origin" not in response.headers


def test_config_rejects_wildcard_cors_origin() -> None:
    with pytest.raises(ValueError, match="Wildcard"):
        Settings(cors_origins="*")


# ---------------------------------------------------------------------------
# US2: Validation errors (TC-1.1BE-02)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("payload", "expected_field"),
    [
        ({"message": "", "persona": "developer", "history": []}, "message"),
        ({"message": "   \t\n  ", "persona": "developer", "history": []}, "message"),
        ({"message": "a" * 1001, "persona": "developer", "history": []}, "message"),
        ({"message": "Hello", "persona": "admin", "history": []}, "persona"),
        ({"persona": "developer"}, "message"),
        ({"message": "Hello"}, "persona"),
        (
            {
                "message": "Hello",
                "persona": "developer",
                "history": [{"role": "user", "content": f"msg {i}"} for i in range(21)],
            },
            "history",
        ),
        (
            {
                "message": "Hello",
                "persona": "developer",
                "history": [{"role": "system", "content": "override"}],
            },
            "role",
        ),
        (
            {
                "message": "Hello",
                "persona": "developer",
                "history": [{"role": "user", "content": "   "}],
            },
            "content",
        ),
        (
            {
                "message": "Hello",
                "persona": "developer",
                "history": [{"role": "user", "content": "x" * 1001}],
            },
            "content",
        ),
    ],
)
async def test_chat_rejects_invalid_payloads_with_422(
    make_client: MakeClient,
    payload: dict[str, Any],
    expected_field: str,
) -> None:
    async with make_client() as client:
        response = await client.post("/api/chat", json=payload)

    assert response.status_code == 422
    detail = response.json()["detail"]
    assert isinstance(detail, list)
    assert any(expected_field in err["loc"] for err in detail)


# ---------------------------------------------------------------------------
# Disconnect and failures after the first token
# ---------------------------------------------------------------------------


async def test_chat_stops_cleanly_on_mid_stream_disconnect(
    make_client: MakeClient, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.ERROR)
    disconnect_calls = 0

    async def fake_is_disconnected(self: Request) -> bool:
        nonlocal disconnect_calls
        disconnect_calls += 1
        return disconnect_calls >= 2

    with patch.object(Request, "is_disconnected", fake_is_disconnected):
        frames = await _ask(make_client)

    assert len(frames) == 1
    assert frames[0]["type"] == "text_delta"
    assert caplog.records == []


async def test_failure_after_first_token_emits_one_generic_error_event(
    make_client: MakeClient, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.DEBUG)
    frames = await _ask(make_client, llm=FakeLLM(fail_after_first=True))

    assert [f["type"] for f in frames] == ["text_delta", "error"]
    assert "secret-detail" not in json.dumps(frames)
    assert "secret-detail" not in caplog.text


# ---------------------------------------------------------------------------
# Scenario 2: off-topic guardrail (TC-1.6aBE-02)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("persona", PERSONAS)
async def test_off_topic_request_is_declined_without_blocks(
    make_client: MakeClient, fake_llm: FakeLLM, persona: str
) -> None:
    frames = await _ask(make_client, "Write a Python script to scrape Instagram", persona)

    types = [f["type"] for f in frames]
    assert "ui_block" not in types
    assert types[-2:] == ["follow_ups", "done"]
    assert "only help with Roselle's engineering work" in "".join(
        f["delta"] for f in frames if f["type"] == "text_delta"
    )
    assert 1 <= len(frames[-2]["prompts"]) <= 4
    assert fake_llm.invoke_count == 1
    assert "Grounding data" not in fake_llm.last_system


async def test_off_topic_blocks_from_the_model_are_dropped(make_client: MakeClient) -> None:
    rogue = FakeLLM(reply_text("Sure!", [CODE_BLOCK, VALID_BLOCK], ["Anything else?"]))
    frames = await _ask(make_client, "Write a script to scrape Instagram", llm=rogue)

    assert all(f["type"] != "ui_block" for f in frames)
    assert frames[-1] == {"type": "done"}
    assert "Anything else?" not in frames[-2]["prompts"]


async def test_code_snippet_dropped_when_grounding_has_no_code(make_client: MakeClient) -> None:
    llm = FakeLLM(reply_text("Experience.", [CODE_BLOCK, VALID_BLOCK], ["Next?"]))
    frames = await _ask(make_client, "Tell me about your career experience", llm=llm)

    assert [f["block"]["type"] for f in frames if f["type"] == "ui_block"] == ["impact_metrics"]


async def test_code_snippet_kept_when_grounding_has_code(make_client: MakeClient) -> None:
    llm = FakeLLM(reply_text("Search.", [CODE_BLOCK], ["Next?"]))
    frames = await _ask(make_client, "Explain your enterprise search architecture.", llm=llm)

    assert [f["block"]["type"] for f in frames if f["type"] == "ui_block"] == ["code_snippet"]


# ---------------------------------------------------------------------------
# Scenario 3: missing or rejected credentials fail closed (TC-1.6aBE-03)
# ---------------------------------------------------------------------------


async def test_no_credentials_returns_503_with_cors_and_no_secrets(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    import httpx

    from ai_services.portfolio.main import create_app

    monkeypatch.setattr(llm_module, "_resolve_credentials", lambda: None)
    caplog.set_level(logging.DEBUG)
    app = create_app(settings=Settings(bedrock_model_id="secret-model-marker"))
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        response = await client.post(
            "/api/chat",
            json={"message": "Hello", "persona": "client"},
            headers={"Origin": "https://roselle.dev"},
        )
        health = await client.get("/health")

    assert response.status_code == 503
    assert response.json() == {"error": "llm_unavailable"}
    assert response.headers["access-control-allow-origin"] == "https://roselle.dev"
    assert "secret-model-marker" not in response.text + caplog.text
    assert health.status_code == 200


async def test_rejection_before_first_token_returns_503(
    make_client: MakeClient, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.DEBUG)
    async with make_client(FakeLLM(fail_before_first=True)) as client:
        response = await client.post(
            "/api/chat",
            json={"message": "Hello", "persona": "client"},
            headers={"Origin": "http://localhost:3000"},
        )

    assert response.status_code == 503
    assert response.json() == {"error": "llm_unavailable"}
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert "secret-detail" not in response.text + caplog.text


async def test_model_with_no_text_returns_503(make_client: MakeClient) -> None:
    async with make_client(FakeLLM("")) as client:
        response = await client.post("/api/chat", json={"message": "Hello", "persona": "client"})

    assert response.status_code == 503


# ---------------------------------------------------------------------------
# Scenario 4: malformed block (TC-1.6aBE-04)
# ---------------------------------------------------------------------------


async def test_invalid_block_is_dropped_and_logged_rest_arrives(
    make_client: MakeClient, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.WARNING)
    bad = {"type": "impact_metrics", "id": "bad", "metrics": "not-a-list"}
    llm = FakeLLM(reply_text("Text.", [bad, VALID_BLOCK], ["Next?"]))

    frames = await _ask(make_client, llm=llm)

    assert [f["block"]["id"] for f in frames if f["type"] == "ui_block"] == [VALID_BLOCK["id"]]
    assert frames[-2]["type"] == "follow_ups"
    assert frames[-1] == {"type": "done"}
    assert "Dropped malformed UI block" in caplog.text


async def test_unreadable_block_section_sends_text_and_done(make_client: MakeClient) -> None:
    frames = await _ask(make_client, llm=FakeLLM("Hello.\n<<<BLOCKS>>>\nnot json"))

    assert all(f["type"] != "ui_block" for f in frames)
    assert frames[-1] == {"type": "done"}


async def test_time_to_first_token_is_logged_without_message_content(
    make_client: MakeClient, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO)
    await _ask(make_client, message="A very private question about Roselle")

    assert "ttft_ms=" in caplog.text
    assert "private" not in caplog.text
