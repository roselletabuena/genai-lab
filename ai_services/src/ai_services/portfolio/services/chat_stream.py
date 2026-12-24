"""Parser for the model's reply: streamed prose, then a block section.

The model writes prose, then `BLOCK_MARKER`, then one JSON object
`{"blocks": [...], "followUps": [...]}`. Prose is released as it arrives; only a
possible partial marker at the end of the buffer is held back.
"""

import json
import logging
import re
from dataclasses import dataclass, field
from typing import Any

logger = logging.getLogger(__name__)

BLOCK_MARKER = "<<<BLOCKS>>>"
MAX_FOLLOW_UPS = 4
_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE)


@dataclass
class ParsedTail:
    """Blocks (unvalidated) and follow-up prompts read from the block section."""

    blocks: list[Any] = field(default_factory=list)
    follow_ups: list[str] = field(default_factory=list)


class ReplyParser:
    """Incrementally split model output into prose deltas and a block section."""

    def __init__(self) -> None:
        self._buffer = ""
        self._tail = ""
        self._in_tail = False

    def feed(self, chunk: str) -> list[str]:
        """Take one model chunk and return the prose that is safe to send now."""
        if self._in_tail:
            self._tail += chunk
            return []
        self._buffer += chunk
        index = self._buffer.find(BLOCK_MARKER)
        if index >= 0:
            prose = self._buffer[:index].rstrip()
            self._tail = self._buffer[index + len(BLOCK_MARKER) :]
            self._buffer = ""
            self._in_tail = True
            return [prose] if prose else []
        # Hold back a possible partial marker and any whitespace before it.
        safe = self._buffer[: len(self._buffer) - self._partial_marker_length()]
        ready = safe.rstrip()
        self._buffer = self._buffer[len(ready) :]
        return [ready] if ready else []

    def finish(self) -> tuple[list[str], ParsedTail]:
        """Flush held-back prose and parse the block section."""
        prose = []
        if not self._in_tail and self._buffer.strip():
            prose.append(self._buffer.rstrip())
        self._buffer = ""
        return prose, parse_tail(self._tail)

    def _partial_marker_length(self) -> int:
        for size in range(min(len(BLOCK_MARKER) - 1, len(self._buffer)), 0, -1):
            if BLOCK_MARKER.startswith(self._buffer[-size:]):
                return size
        return 0


def parse_tail(raw: str) -> ParsedTail:
    """Read the JSON block section; anything unreadable yields an empty result."""
    text = _FENCE.sub("", raw.strip())
    if not text:
        return ParsedTail()
    try:
        data = json.loads(text)
    except ValueError:
        logger.warning("Model block section was not valid JSON; no blocks sent.")
        return ParsedTail()
    if not isinstance(data, dict):
        logger.warning("Model block section was not a JSON object; no blocks sent.")
        return ParsedTail()
    blocks = data.get("blocks")
    prompts = data.get("followUps", data.get("follow_ups"))
    return ParsedTail(
        blocks=blocks if isinstance(blocks, list) else [],
        follow_ups=clean_follow_ups(prompts),
    )


def clean_follow_ups(prompts: object) -> list[str]:
    """Keep non-empty string prompts, at most `MAX_FOLLOW_UPS`."""
    if not isinstance(prompts, list):
        return []
    cleaned = [p.strip() for p in prompts if isinstance(p, str) and p.strip()]
    return cleaned[:MAX_FOLLOW_UPS]
