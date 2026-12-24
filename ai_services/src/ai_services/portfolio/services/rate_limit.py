"""Per-visitor rate limit and global daily request cap, enforced before the model call.

Counters live behind the `LimitStore` seam: DynamoDB in production (conditional writes,
so concurrent Lambda instances cannot exceed a limit) and an in-memory store for tests
and local development.
"""

import asyncio
import hashlib
import json
import logging
import math
import time
from datetime import UTC, datetime
from typing import Any, Protocol

import boto3
from botocore.exceptions import ClientError
from fastapi import Request

from ai_services.portfolio.config import Settings
from ai_services.portfolio.schemas import ChatRequest
from ai_services.portfolio.services.llm import LLMUnavailable

logger = logging.getLogger(__name__)

MAX_WRITE_ATTEMPTS = 5
CONDITION_FAILED = "ConditionalCheckFailedException"
DEV_ENVIRONMENTS = {"development", "test"}


class LimitStoreError(Exception):
    """The counter store could not be read or written."""


class RateLimitExceeded(Exception):  # noqa: N818 - public name fixed by the epic contract
    """A limit was hit; carries the error code and the `Retry-After` seconds."""

    def __init__(self, error: str, retry_after: int) -> None:
        super().__init__(error)
        self.error = error
        self.retry_after = max(1, retry_after)


class LimitStore(Protocol):
    async def record_visitor(
        self, visitor: str, *, limit: int, window_seconds: int, now: float
    ) -> int | None:
        """Record a request in the visitor's window; return `Retry-After` seconds if over."""
        ...

    async def increment_daily(self, day: str, *, cap: int, now: float) -> bool:
        """Count one request for the UTC day; `False` when the cap is already used."""
        ...


def seconds_until_next_utc_day(now: float) -> int:
    return max(1, math.ceil(86400 - now % 86400))


def _retry_after(oldest_ms: int, window_seconds: int, now_ms: int) -> int:
    return max(1, math.ceil((oldest_ms + window_seconds * 1000 - now_ms) / 1000))


class InMemoryLimitStore:
    """Single-process store used by tests and local development."""

    def __init__(self) -> None:
        self._hits: dict[str, list[int]] = {}
        self._daily: dict[str, int] = {}
        self._lock = asyncio.Lock()

    async def record_visitor(
        self, visitor: str, *, limit: int, window_seconds: int, now: float
    ) -> int | None:
        now_ms = int(now * 1000)
        async with self._lock:
            hits = [h for h in self._hits.get(visitor, []) if h > now_ms - window_seconds * 1000]
            if len(hits) >= limit:
                self._hits[visitor] = hits
                return _retry_after(hits[0], window_seconds, now_ms)
            hits.append(now_ms)
            self._hits[visitor] = hits
            return None

    async def increment_daily(self, day: str, *, cap: int, now: float) -> bool:
        async with self._lock:
            if self._daily.get(day, 0) >= cap:
                return False
            self._daily[day] = self._daily.get(day, 0) + 1
            return True


def _is_condition_failure(exc: ClientError) -> bool:
    return exc.response.get("Error", {}).get("Code") == CONDITION_FAILED


class DynamoLimitStore:
    """DynamoDB store: keys `visitor#<sha256>` and `daily#<YYYY-MM-DD>`, TTL `expiresAt`."""

    def __init__(self, table: str, *, client: Any = None, region: str = "us-east-1") -> None:
        self._table = table
        self._client = client or boto3.client("dynamodb", region_name=region)

    async def record_visitor(
        self, visitor: str, *, limit: int, window_seconds: int, now: float
    ) -> int | None:
        try:
            return await asyncio.to_thread(
                self._record_visitor, visitor, limit, window_seconds, now
            )
        except ClientError as exc:
            raise LimitStoreError(type(exc).__name__) from exc

    def _record_visitor(
        self, visitor: str, limit: int, window_seconds: int, now: float
    ) -> int | None:
        pk = f"visitor#{visitor}"
        now_ms = int(now * 1000)
        for _ in range(MAX_WRITE_ATTEMPTS):
            found = self._client.get_item(
                TableName=self._table, Key={"pk": {"S": pk}}, ConsistentRead=True
            ).get("Item")
            hits: list[int] = []
            version: int | None = None
            if found:
                version = int(found["version"]["N"])
                hits = [
                    h
                    for h in (int(v["N"]) for v in found["hits"]["L"])
                    if h > now_ms - window_seconds * 1000
                ]
            if len(hits) >= limit:
                return _retry_after(hits[0], window_seconds, now_ms)
            hits.append(now_ms)
            item = {
                "pk": {"S": pk},
                "hits": {"L": [{"N": str(h)} for h in hits]},
                "version": {"N": str((version or 0) + 1)},
                "expiresAt": {"N": str(int(now) + window_seconds + 60)},
            }
            try:
                if version is None:
                    self._client.put_item(
                        TableName=self._table,
                        Item=item,
                        ConditionExpression="attribute_not_exists(pk)",
                    )
                else:
                    self._client.put_item(
                        TableName=self._table,
                        Item=item,
                        ConditionExpression="#v = :v",
                        ExpressionAttributeNames={"#v": "version"},
                        ExpressionAttributeValues={":v": {"N": str(version)}},
                    )
            except ClientError as exc:
                if _is_condition_failure(exc):
                    continue  # lost a race with another instance: read and decide again
                raise
            return None
        raise LimitStoreError("write contention")

    async def increment_daily(self, day: str, *, cap: int, now: float) -> bool:
        try:
            return await asyncio.to_thread(self._increment_daily, day, cap, now)
        except ClientError as exc:
            raise LimitStoreError(type(exc).__name__) from exc

    def _increment_daily(self, day: str, cap: int, now: float) -> bool:
        expires = int(now - now % 86400) + 2 * 86400
        try:
            self._client.update_item(
                TableName=self._table,
                Key={"pk": {"S": f"daily#{day}"}},
                UpdateExpression="ADD #c :one SET expiresAt = :exp",
                ConditionExpression="attribute_not_exists(pk) OR #c < :cap",
                ExpressionAttributeNames={"#c": "count"},
                ExpressionAttributeValues={
                    ":one": {"N": "1"},
                    ":cap": {"N": str(cap)},
                    ":exp": {"N": str(expires)},
                },
            )
        except ClientError as exc:
            if _is_condition_failure(exc):
                return False
            raise
        return True


def get_limit_store(request: Request) -> LimitStore:
    """The app's counter store; built on first use from settings, failing closed in production."""
    state = request.app.state
    store: LimitStore | None = getattr(state, "limit_store", None)
    if store is not None:
        return store
    settings: Settings = state.settings
    if settings.rate_limit_table:
        store = DynamoLimitStore(settings.rate_limit_table, region=settings.aws_region)
    elif settings.app_env in DEV_ENVIRONMENTS:
        logger.warning("RATE_LIMIT_TABLE is empty; using an in-memory limit store.")
        store = InMemoryLimitStore()
    else:
        logger.error("RATE_LIMIT_TABLE is not set; refusing requests.")
        raise LLMUnavailable
    state.limit_store = store
    return store


def client_address(request: Request, settings: Settings) -> str:
    """Caller address from the trusted proxy header, else the connection. Never X-Forwarded-For."""
    header = settings.trust_proxy_header.strip()
    if header:
        raw = request.headers.get(header)
        if raw:
            try:
                parsed = json.loads(raw)
                source_ip = parsed["http"]["sourceIp"]
                if isinstance(source_ip, str) and source_ip:
                    return source_ip
            except (ValueError, KeyError, TypeError):
                logger.warning("Proxy header %s has no readable http.sourceIp.", header)
    return request.client.host if request.client else "unknown"


def visitor_key(address: str) -> str:
    return hashlib.sha256(address.encode()).hexdigest()


async def enforce_limits(payload: ChatRequest, request: Request) -> None:
    """Route dependency: per-visitor window, then daily cap; store errors become 503.

    Taking the validated `ChatRequest` means invalid bodies (422) are never counted.
    """
    del payload
    settings: Settings = request.app.state.settings
    store = get_limit_store(request)
    now = time.time()
    visitor = visitor_key(client_address(request, settings))
    try:
        retry = await store.record_visitor(
            visitor,
            limit=settings.rate_limit_per_visitor,
            window_seconds=settings.rate_limit_window_seconds,
            now=now,
        )
        if retry is not None:
            raise RateLimitExceeded("rate_limit_exceeded", retry)
        day = datetime.fromtimestamp(now, UTC).strftime("%Y-%m-%d")
        if not await store.increment_daily(day, cap=settings.daily_request_cap, now=now):
            raise RateLimitExceeded("daily_cap_reached", seconds_until_next_utc_day(now))
    except LimitStoreError as exc:
        logger.warning("Limit store failed (%s).", exc)
        raise LLMUnavailable from exc
