"""Integration and validation tests for POST /api/chat (GL-60)."""

import asyncio
import json
import logging
from collections.abc import AsyncIterator
from typing import Any
from unittest.mock import patch

import httpx
import pytest
from starlette.requests import Request

from ai_services.portfolio.config import Settings
from ai_services.portfolio.main import create_app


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


def _make_client(settings: Settings | None = None) -> httpx.AsyncClient:
    app = create_app(settings=settings)
    transport = httpx.ASGITransport(app=app)
    return httpx.AsyncClient(transport=transport, base_url="http://testserver")


# ---------------------------------------------------------------------------
# US1: Valid streaming request (TC-1.1BE-01) & CORS
# ---------------------------------------------------------------------------


async def test_chat_streams_text_deltas_and_done_frame() -> None:
    async with _make_client() as client:
        async with client.stream(
            "POST",
            "/api/chat",
            json={
                "message": "What AWS systems has Roselle built?",
                "persona": "developer",
                "history": [],
            },
        ) as response:
            assert response.status_code == 200
            assert response.headers["content-type"].startswith("text/event-stream")
            assert response.headers["cache-control"] == "no-cache"
            assert response.headers["x-accel-buffering"] == "no"
            raw_body = (await response.aread()).decode("utf-8")

    frames = _parse_sse_frames(raw_body)
    deltas = [frame for frame in frames if frame["type"] == "text_delta"]
    assert deltas
    assert all(isinstance(frame["delta"], str) and frame["delta"] for frame in deltas)
    assert frames[-1] == {"type": "done"}
    assert sum(1 for frame in frames if frame["type"] == "done") == 1


@pytest.mark.parametrize("persona", ["recruiter", "developer", "client"])
async def test_chat_accepts_all_supported_personas_and_tailors_reply(persona: str) -> None:
    async with _make_client() as client:
        async with client.stream(
            "POST",
            "/api/chat",
            json={"message": "Tell me about Roselle's work.", "persona": persona},
        ) as response:
            assert response.status_code == 200
            raw_body = (await response.aread()).decode("utf-8")

    frames = _parse_sse_frames(raw_body)
    assert frames[-1] == {"type": "done"}
    full_text = "".join(f["delta"] for f in frames if f["type"] == "text_delta")
    assert full_text.strip()


async def test_chat_replies_differ_by_persona() -> None:
    replies: dict[str, str] = {}
    async with _make_client() as client:
        for persona in ("recruiter", "developer", "client"):
            response = await client.post(
                "/api/chat",
                json={"message": "Summarize experience", "persona": persona, "history": []},
            )
            assert response.status_code == 200
            frames = _parse_sse_frames(response.text)
            replies[persona] = "".join(f["delta"] for f in frames if f["type"] == "text_delta")

    assert len(set(replies.values())) == 3


async def test_chat_accepts_history_up_to_20_turns_and_1000_char_message() -> None:
    history = [
        {"role": "user" if i % 2 == 0 else "assistant", "content": f"Turn {i}"} for i in range(20)
    ]
    async with _make_client() as client:
        response = await client.post(
            "/api/chat",
            json={
                "message": "a" * 1000,
                "persona": "recruiter",
                "history": history,
            },
        )

    assert response.status_code == 200
    frames = _parse_sse_frames(response.text)
    assert frames[-1] == {"type": "done"}


@pytest.mark.parametrize(
    "origin",
    ["https://roselle.dev", "https://www.roselle.dev", "http://localhost:3000"],
)
async def test_cors_preflight_allows_configured_origins(origin: str) -> None:
    async with _make_client() as client:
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


async def test_cors_preflight_rejects_unlisted_origin() -> None:
    async with _make_client() as client:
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
    payload: dict[str, Any],
    expected_field: str,
) -> None:
    async with _make_client() as client:
        response = await client.post("/api/chat", json=payload)

    assert response.status_code == 422
    detail = response.json()["detail"]
    assert isinstance(detail, list)
    assert any(expected_field in err["loc"] for err in detail)


# ---------------------------------------------------------------------------
# US3: Client disconnect & mid-stream error handling (TC-1.1BE-03)
# ---------------------------------------------------------------------------


async def test_chat_stops_cleanly_on_mid_stream_disconnect(
    caplog: pytest.LogCaptureFixture,
) -> None:
    caplog.set_level(logging.ERROR)
    disconnect_calls = 0

    async def fake_is_disconnected(self: Request) -> bool:
        nonlocal disconnect_calls
        disconnect_calls += 1
        return disconnect_calls >= 2

    with patch.object(Request, "is_disconnected", fake_is_disconnected):
        async with _make_client() as client:
            response = await client.post(
                "/api/chat",
                json={"message": "Tell me about AWS.", "persona": "developer", "history": []},
            )

    assert response.status_code == 200
    frames = _parse_sse_frames(response.text)
    assert len(frames) == 1
    assert frames[0]["type"] == "text_delta"
    assert caplog.records == []


async def test_chat_stops_cleanly_when_cancelled_before_first_chunk(
    caplog: pytest.LogCaptureFixture,
) -> None:
    caplog.set_level(logging.ERROR)

    async def cancelled_stream(*_args: Any, **_kwargs: Any) -> AsyncIterator[str]:
        raise asyncio.CancelledError
        yield ""  # pragma: no cover

    with patch("ai_services.portfolio.routers.chat.iter_reply_chunks", cancelled_stream):
        async with _make_client() as client:
            response = await client.post(
                "/api/chat",
                json={"message": "Hello", "persona": "developer", "history": []},
            )

    assert response.status_code == 200
    assert response.text == ""
    assert caplog.records == []


async def test_chat_emits_error_event_on_unexpected_mid_stream_exception() -> None:
    async def failing_stream(*_args: Any, **_kwargs: Any) -> AsyncIterator[str]:
        yield "partial "
        raise RuntimeError("boom secret detail")

    with patch("ai_services.portfolio.routers.chat.iter_reply_chunks", failing_stream):
        async with _make_client() as client:
            response = await client.post(
                "/api/chat",
                json={"message": "Hello", "persona": "developer", "history": []},
            )

    assert response.status_code == 200
    frames = _parse_sse_frames(response.text)
    assert len(frames) == 2
    assert frames[0] == {"type": "text_delta", "delta": "partial "}
    assert frames[1]["type"] == "error"
    assert "boom secret detail" not in frames[1]["message"]
    assert all(frame["type"] != "done" for frame in frames)


# ---------------------------------------------------------------------------
# GL-64: ui_block and follow_ups frames
# ---------------------------------------------------------------------------

PERSONAS = ("recruiter", "developer", "client")
SEARCH = "Explain your enterprise search architecture."
EXPERIENCE = "Tell me about your professional experience."
PROJECTS = "Show me your most interesting AI projects."
EXPECTED_BLOCKS = {
    SEARCH: {
        "recruiter": ["architecture_diagram", "tradeoff_matrix", "skills_certs"],
        "developer": ["architecture_diagram", "tradeoff_matrix", "code_snippet"],
        "client": ["architecture_diagram", "tradeoff_matrix", "impact_metrics"],
    },
    EXPERIENCE: {
        "recruiter": ["impact_metrics", "experience_timeline", "skills_certs"],
        "developer": ["experience_timeline", "skills_certs"],
        "client": ["impact_metrics", "experience_timeline"],
    },
    PROJECTS: {
        "recruiter": ["project_cards", "skills_certs"],
        "developer": ["project_cards", "architecture_diagram", "code_snippet"],
        "client": ["project_cards", "impact_metrics"],
    },
}


async def _ask(message: str, persona: str) -> list[dict[str, Any]]:
    async with _make_client() as client:
        response = await client.post("/api/chat", json={"message": message, "persona": persona})
    assert response.status_code == 200
    return _parse_sse_frames(response.text)


def _block_types(frames: list[dict[str, Any]]) -> list[str]:
    return [frame["block"]["type"] for frame in frames if frame["type"] == "ui_block"]


@pytest.mark.parametrize("persona", PERSONAS)
@pytest.mark.parametrize("message", [SEARCH, EXPERIENCE, PROJECTS])
async def test_stream_orders_frames_and_selects_blocks_per_lens(message: str, persona: str) -> None:
    frames = await _ask(message, persona)

    types = [frame["type"] for frame in frames]
    text_count = types.count("text_delta")
    expected = EXPECTED_BLOCKS[message][persona]
    assert text_count >= 1
    assert types == ["text_delta"] * text_count + ["ui_block"] * len(expected) + [
        "follow_ups",
        "done",
    ]
    assert _block_types(frames) == expected
    prompts = frames[-2]["prompts"]
    assert 1 <= len(prompts) <= 4
    assert all(prompts)


@pytest.mark.parametrize("message", [SEARCH, EXPERIENCE, PROJECTS])
async def test_prose_differs_between_lenses(message: str) -> None:
    replies = set()
    for persona in PERSONAS:
        frames = await _ask(message, persona)
        replies.add("".join(f["delta"] for f in frames if f["type"] == "text_delta"))

    assert len(replies) == 3


@pytest.mark.parametrize(
    ("message", "expected_first_block"),
    [
        ("Career experience with enterprise search projects", "architecture_diagram"),
        ("Which projects shaped your career?", "impact_metrics"),
        ("What is the weather?", "skills_certs"),
        ("How do you store average values?", "skills_certs"),
    ],
)
async def test_topic_precedence_and_fallback(message: str, expected_first_block: str) -> None:
    frames = await _ask(message, "recruiter")

    assert _block_types(frames)[0] == expected_first_block


async def test_block_ids_are_unique_across_replies() -> None:
    ids = [
        frame["block"]["id"]
        for _ in range(2)
        for frame in await _ask(SEARCH, "developer")
        if frame["type"] == "ui_block"
    ]

    assert len(ids) == len(set(ids))


async def test_placeholder_values_stay_marked() -> None:
    frames = await _ask(EXPERIENCE, "recruiter")
    blocks = {f["block"]["type"]: f["block"] for f in frames if f["type"] == "ui_block"}

    assert any(m.get("isPlaceholder") for m in blocks["impact_metrics"]["metrics"])
    assert all("Placeholder" in r["company"] for r in blocks["experience_timeline"]["roles"])
    assert all("Placeholder" in c["year"] for c in blocks["skills_certs"]["certifications"])
