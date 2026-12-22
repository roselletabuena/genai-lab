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
    assert len(frames) >= 2
    assert all(frame["type"] == "text_delta" for frame in frames[:-1])
    assert all(isinstance(frame["delta"], str) and frame["delta"] for frame in frames[:-1])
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
        {"role": "user" if i % 2 == 0 else "assistant", "content": f"Turn {i}"}
        for i in range(20)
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
