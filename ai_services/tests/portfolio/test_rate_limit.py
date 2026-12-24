"""Rate limits and the daily cap, tested through `POST /api/chat` with an in-memory store."""

from typing import Any

import httpx
import pytest
from botocore.exceptions import ClientError

from ai_services.portfolio.config import Settings
from ai_services.portfolio.main import create_app
from ai_services.portfolio.services.llm import get_llm
from ai_services.portfolio.services.rate_limit import (
    DynamoLimitStore,
    InMemoryLimitStore,
    LimitStoreError,
    seconds_until_next_utc_day,
)
from tests.portfolio.conftest import FakeLLM

ORIGIN = "http://localhost:3000"
BODY = {"message": "What has Roselle built?", "persona": "recruiter", "history": []}


def _client(
    llm: FakeLLM,
    store: Any = None,
    *,
    per_visitor: int = 10,
    daily: int = 500,
    **settings: Any,
) -> httpx.AsyncClient:
    config = Settings(rate_limit_per_visitor=per_visitor, daily_request_cap=daily, **settings)
    app = create_app(settings=config, limit_store=store or InMemoryLimitStore())
    app.dependency_overrides[get_llm] = lambda: llm
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app, client=("203.0.113.7", 1234)),
        base_url="http://testserver",
    )


class BrokenStore:
    async def record_visitor(self, *_: Any, **__: Any) -> int | None:
        raise LimitStoreError("down")

    async def increment_daily(self, *_: Any, **__: Any) -> bool:
        raise LimitStoreError("down")


async def test_visitor_limit_blocks_third_request() -> None:  # TC-1.6bBE-01
    llm = FakeLLM()
    async with _client(llm, per_visitor=2) as client:
        statuses = [(await client.post("/api/chat", json=BODY)).status_code for _ in range(3)]
        response = await client.post("/api/chat", json=BODY)
    assert statuses == [200, 200, 429]
    assert response.json() == {"error": "rate_limit_exceeded"}
    assert int(response.headers["retry-after"]) >= 1
    assert llm.invoke_count == 2


async def test_daily_cap_blocks_fourth_request_across_visitors() -> None:  # TC-1.6bBE-02
    llm = FakeLLM()
    store = InMemoryLimitStore()
    async with _client(llm, store, daily=3) as first, _client(llm, store, daily=3) as second:
        results = [
            await first.post("/api/chat", json=BODY),
            await second.post("/api/chat", json=BODY, headers={"x-amzn-request-context": "{}"}),
            await first.post("/api/chat", json=BODY),
        ]
        blocked = await second.post("/api/chat", json=BODY)
    assert [r.status_code for r in results] == [200, 200, 200]
    assert blocked.status_code == 429
    assert blocked.json() == {"error": "daily_cap_reached"}
    assert 1 <= int(blocked.headers["retry-after"]) <= 86400
    assert llm.invoke_count == 3


async def test_two_distinct_ips_have_separate_visitor_windows() -> None:
    llm = FakeLLM()
    store = InMemoryLimitStore()
    settings = {"trust_proxy_header": "x-amzn-request-context"}
    async with _client(llm, store, per_visitor=1, **settings) as client:

        def ctx(ip: str) -> dict[str, str]:
            return {"x-amzn-request-context": f'{{"http": {{"sourceIp": "{ip}"}}}}'}

        a = await client.post("/api/chat", json=BODY, headers=ctx("198.51.100.1"))
        b = await client.post("/api/chat", json=BODY, headers=ctx("198.51.100.2"))
        a2 = await client.post("/api/chat", json=BODY, headers=ctx("198.51.100.1"))
    assert (a.status_code, b.status_code, a2.status_code) == (200, 200, 429)


async def test_visitor_over_limit_does_not_use_daily_cap() -> None:
    llm = FakeLLM()
    async with _client(llm, per_visitor=1, daily=2) as client:
        codes = [(await client.post("/api/chat", json=BODY)).status_code for _ in range(4)]
    assert codes == [200, 429, 429, 429]
    assert llm.invoke_count == 1


async def test_normal_traffic_streams() -> None:  # TC-1.6bBE-03
    llm = FakeLLM()
    async with _client(llm) as client:
        response = await client.post("/api/chat", json=BODY)
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert '"type":"done"' in response.text
    assert llm.invoke_count == 1


async def test_store_failure_returns_503() -> None:  # TC-1.6bBE-04
    llm = FakeLLM()
    async with _client(llm, BrokenStore()) as client:
        response = await client.post("/api/chat", json=BODY, headers={"origin": ORIGIN})
    assert response.status_code == 503
    assert response.json() == {"error": "llm_unavailable"}
    assert response.headers["access-control-allow-origin"] == ORIGIN
    assert llm.invoke_count == 0


async def test_missing_table_outside_development_fails_closed() -> None:
    llm = FakeLLM()
    app = create_app(settings=Settings(app_env="production"))
    app.dependency_overrides[get_llm] = lambda: llm
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.post("/api/chat", json=BODY)
    assert response.status_code == 503
    assert llm.invoke_count == 0


async def test_limit_responses_carry_cors_headers() -> None:
    llm = FakeLLM()
    async with _client(llm, per_visitor=1, daily=500) as client:
        await client.post("/api/chat", json=BODY)
        limited = await client.post("/api/chat", json=BODY, headers={"origin": ORIGIN})
    assert limited.status_code == 429
    assert limited.headers["access-control-allow-origin"] == ORIGIN
    async with _client(llm, daily=1) as client:
        await client.post("/api/chat", json=BODY)
        # a second visitor identity is not needed: the daily cap is global
        capped = await client.post("/api/chat", json=BODY, headers={"origin": ORIGIN})
    assert capped.json() == {"error": "daily_cap_reached"}
    assert capped.headers["access-control-allow-origin"] == ORIGIN


async def test_forged_forwarded_for_counts_as_same_visitor() -> None:
    llm = FakeLLM()
    async with _client(llm, per_visitor=2) as client:
        codes = []
        for index in range(3):
            response = await client.post(
                "/api/chat", json=BODY, headers={"x-forwarded-for": f"10.0.0.{index}"}
            )
            codes.append(response.status_code)
    assert codes == [200, 200, 429]


async def test_invalid_body_is_not_counted() -> None:
    llm = FakeLLM()
    async with _client(llm, per_visitor=1) as client:
        bad = await client.post("/api/chat", json={"message": "", "persona": "recruiter"})
        good = await client.post("/api/chat", json=BODY)
    assert bad.status_code == 422
    assert good.status_code == 200


async def test_window_slides() -> None:
    store = InMemoryLimitStore()
    assert await store.record_visitor("v", limit=1, window_seconds=60, now=1000.0) is None
    retry = await store.record_visitor("v", limit=1, window_seconds=60, now=1010.0)
    assert retry == 50
    assert await store.record_visitor("v", limit=1, window_seconds=60, now=1061.0) is None


def test_seconds_until_next_utc_day() -> None:
    assert seconds_until_next_utc_day(86400 * 3 + 86399.5) == 1
    assert seconds_until_next_utc_day(86400 * 3) == 86400


class StubDynamo:
    """Boundary stub for the DynamoDB client with conditional-write semantics."""

    def __init__(self) -> None:
        self.items: dict[str, dict[str, Any]] = {}
        self.fail = False

    def _check(self) -> None:
        if self.fail:
            raise ClientError({"Error": {"Code": "ServiceUnavailable"}}, "op")

    def get_item(self, **kwargs: Any) -> dict[str, Any]:
        self._check()
        item = self.items.get(kwargs["Key"]["pk"]["S"])
        return {"Item": item} if item else {}

    def put_item(self, **kwargs: Any) -> None:
        self._check()
        item = kwargs["Item"]
        existing = self.items.get(item["pk"]["S"])
        values = kwargs.get("ExpressionAttributeValues", {})
        if existing is not None and (
            "attribute_not_exists" in kwargs["ConditionExpression"]
            and ":v" not in values
            or ":v" in values
            and existing["version"] != values[":v"]
        ):
            raise ClientError({"Error": {"Code": "ConditionalCheckFailedException"}}, "PutItem")
        self.items[item["pk"]["S"]] = item

    def update_item(self, **kwargs: Any) -> None:
        self._check()
        pk = kwargs["Key"]["pk"]["S"]
        cap = int(kwargs["ExpressionAttributeValues"][":cap"]["N"])
        item = self.items.setdefault(pk, {"pk": {"S": pk}, "count": {"N": "0"}})
        if int(item["count"]["N"]) >= cap:
            raise ClientError({"Error": {"Code": "ConditionalCheckFailedException"}}, "UpdateItem")
        item["count"] = {"N": str(int(item["count"]["N"]) + 1)}


async def test_dynamo_store_enforces_both_limits() -> None:
    store = DynamoLimitStore("table", client=StubDynamo())
    assert await store.record_visitor("abc", limit=1, window_seconds=60, now=1000.0) is None
    assert await store.record_visitor("abc", limit=1, window_seconds=60, now=1001.0) == 59
    assert await store.increment_daily("2026-12-24", cap=1, now=1000.0) is True
    assert await store.increment_daily("2026-12-24", cap=1, now=1000.0) is False


async def test_dynamo_store_wraps_errors() -> None:
    stub = StubDynamo()
    stub.fail = True
    store = DynamoLimitStore("table", client=stub)
    with pytest.raises(LimitStoreError):
        await store.record_visitor("abc", limit=1, window_seconds=60, now=1000.0)
    with pytest.raises(LimitStoreError):
        await store.increment_daily("2026-12-24", cap=1, now=1000.0)
