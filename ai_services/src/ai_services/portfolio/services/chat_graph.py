"""Two-node LangGraph workflow for grounded, lens-adapted portfolio replies.

`route_and_retrieve` is pure: it reads the question and `portfolio_data.json` and
makes no model call. `stream_response_with_blocks` makes the single model call and
emits typed stream events through the graph's custom stream.
"""

import json
import logging
import re
from collections.abc import Sequence
from pathlib import Path
from typing import Any, Literal, TypedDict

from langchain_core.runnables import RunnableConfig
from langgraph.config import get_stream_writer
from langgraph.graph import END, START, StateGraph

from ai_services.portfolio.blocks import validate_block
from ai_services.portfolio.schemas import (
    ChatMessage,
    FollowUpsEvent,
    Persona,
    TextDeltaEvent,
    UIBlockEvent,
)
from ai_services.portfolio.services.chat_stream import BLOCK_MARKER, ReplyParser
from ai_services.portfolio.services.llm import ChatLLM, ChatTurn

logger = logging.getLogger(__name__)

Topic = Literal["enterprise_search", "experience", "projects", "general"]

MODEL_HISTORY_LIMIT = 8

_DATA: dict[str, Any] = json.loads(
    Path(__file__).with_name("portfolio_data.json").read_text(encoding="utf-8")
)

# Order is the precedence when a question matches several topics.
_TOPIC_PATTERNS: tuple[tuple[Topic, re.Pattern[str]], ...] = (
    (
        "enterprise_search",
        re.compile(r"\b(enterprise search|search architecture|rag|opensearch)\b"),
    ),
    ("experience", re.compile(r"\b(experience|career|background|resume|work history)\b")),
    ("projects", re.compile(r"\b(projects?|genai products|shipped)\b")),
)

_PORTFOLIO_KEYWORDS = re.compile(
    r"\b(roselle|experience|career|resume|background|certifications?|skills?|"
    r"enterprise search|rag|opensearch|bedrock|aws|portfolio)\b"
)
_OFF_TOPIC_REQUEST = re.compile(
    r"\b(write|generate|create|build|code|make|draft)\b.{0,40}"
    r"\b(script|code|program|function|bot|essay|poem|story|song|joke|homework)\b"
    r"|\b(scrape|scraper|scraping|weather|recipe|horoscope|lottery|translate|instagram|"
    r"facebook|tiktok|twitter|homework)\b"
)

# Dataset keys sent as grounding for each topic.
_GROUNDING_KEYS: dict[Topic, tuple[str, ...]] = {
    "enterprise_search": (
        "searchDiagram",
        "searchTradeoffs",
        "searchMetrics",
        "codeSnippet",
        "skillGroups",
        "projects",
    ),
    "experience": ("experienceRoles", "experienceMetrics", "skillGroups", "certifications"),
    "projects": ("projects", "projectMetrics", "portfolioDiagram", "codeSnippet"),
    "general": ("skillGroups", "certifications", "experienceRoles", "projects"),
}

_FOLLOW_UPS: dict[Topic, tuple[str, ...]] = {
    "enterprise_search": (
        "Show me your most interesting AI projects.",
        "Tell me about your professional experience.",
    ),
    "experience": (
        "What are your core technical skills and certifications?",
        "Show me your most interesting AI projects.",
        "Explain your enterprise search architecture.",
    ),
    "projects": (
        "Explain your enterprise search architecture.",
        "Tell me about your professional experience.",
    ),
    "general": (
        "Tell me about your professional experience.",
        "Show me your most interesting AI projects.",
        "Explain your enterprise search architecture.",
    ),
}

_LENS_STYLE: dict[Persona, str] = {
    "recruiter": (
        "The visitor is a recruiter. Be concise: career summary, scope, impact, "
        "and certifications, with no deep implementation detail."
    ),
    "developer": (
        "The visitor is a developer. Be technical: stack, data flow, trade-offs, "
        "and engineering decisions."
    ),
    "client": (
        "The visitor is a founder or client. Use plain language: business problems, "
        "outcomes, and how the work reduces risk or cost."
    ),
}

_BLOCK_GUIDE = (
    "Block types and the dataset keys they are built from (copy dataset values exactly, "
    "use camelCase field names, and give every block a unique string `id`):\n"
    '- impact_metrics: experienceMetrics, projectMetrics or searchMetrics as {"type", "id", '
    '"title", "metrics"}\n'
    '- experience_timeline: {"type", "id", "title", "roles": experienceRoles}\n'
    '- project_cards: {"type", "id", "title", "projects": projects}\n'
    "- architecture_diagram: searchDiagram or portfolioDiagram\n"
    "- tradeoff_matrix: searchTradeoffs\n"
    '- skills_certs: {"type", "id", "title", "groups": skillGroups, '
    '"certifications": certifications}\n'
    "- code_snippet: codeSnippet"
)

_RULES = (
    "You are the AI guide on Roselle Tabuena's engineering portfolio. Answer ONLY from the "
    "grounding data below. Never invent facts, employers, metrics, links or projects; values "
    "marked as placeholders are sample data and must not be presented as verified. If the data "
    "does not cover the question, say so briefly. Write short plain prose, no markdown headings."
)

_OUTPUT_FORMAT = (
    f"Output format: first the prose answer. Then on its own line write {BLOCK_MARKER} followed "
    'by one JSON object: {"blocks": [...], "followUps": ["...", "..."]}. Include 0 to 3 '
    "blocks that support the answer and 2 to 4 short follow-up questions a visitor could ask "
    "next about Roselle's work."
)

_DECLINE_PROMPT = (
    "You are the AI guide on Roselle Tabuena's engineering portfolio. The visitor's request is "
    "unrelated to Roselle's work. Politely decline in one or two sentences, do not write any "
    "code or fulfil the request, and redirect to Roselle's engineering work (AWS serverless, "
    "enterprise search, applied GenAI, projects, experience). "
    f"Output only the prose; then {BLOCK_MARKER} followed by "
    '{"blocks": [], "followUps": ["..."]} with 2 to 3 follow-up questions about Roselle\'s work.'
)


class ChatState(TypedDict, total=False):
    """Graph state: request fields, then the routing result."""

    message: str
    persona: Persona
    history: list[ChatMessage]
    topic: Topic
    project_ids: list[str]
    grounding: dict[str, Any]
    off_topic: bool


def detect_topic(message: str) -> Topic:
    """Pick the single topic of a question by fixed precedence."""
    lowered = message.lower()
    return next(
        (topic for topic, pattern in _TOPIC_PATTERNS if pattern.search(lowered)),
        "general",
    )


def match_project_ids(message: str) -> list[str]:
    """Ids of dataset projects whose name or id appears in the message (case-insensitive)."""
    lowered = message.lower()
    return [
        project["id"]
        for project in _DATA["projects"]
        if project["id"].lower() in lowered or project["name"].lower() in lowered
    ]


def is_off_topic(message: str, project_ids: Sequence[str]) -> bool:
    """A request for an unrelated task with no sign of a portfolio topic."""
    lowered = message.lower()
    if project_ids or _PORTFOLIO_KEYWORDS.search(lowered):
        return False
    return _OFF_TOPIC_REQUEST.search(lowered) is not None


def route_and_retrieve(state: ChatState) -> ChatState:
    """Choose the topic and the grounding from the dataset. Makes no model call."""
    message = state["message"]
    project_ids = match_project_ids(message)
    off_topic = is_off_topic(message, project_ids)
    topic: Topic = "general" if off_topic else detect_topic(message)
    if project_ids and topic == "general":
        topic = "projects"
    grounding: dict[str, Any] = {}
    if not off_topic:
        grounding = {key: _DATA[key] for key in _GROUNDING_KEYS[topic]}
        if project_ids and "projects" in grounding:
            grounding["projects"] = [p for p in _DATA["projects"] if p["id"] in project_ids]
    return {
        "persona": state["persona"],
        "topic": topic,
        "project_ids": project_ids,
        "grounding": grounding,
        "off_topic": off_topic,
    }


def build_system_prompt(state: ChatState) -> str:
    """System instructions for the single model call."""
    if state["off_topic"]:
        return _DECLINE_PROMPT
    grounding = json.dumps(state["grounding"], ensure_ascii=False)
    return "\n\n".join(
        [
            _RULES,
            _LENS_STYLE[state["persona"]],
            _OUTPUT_FORMAT,
            _BLOCK_GUIDE,
            f"Grounding data (JSON):\n{grounding}",
        ]
    )


def build_turns(history: Sequence[ChatMessage], message: str) -> list[ChatTurn]:
    """Last 8 history messages plus the question, as alternating user/assistant turns."""
    turns: list[ChatTurn] = []
    for item in [*history[-MODEL_HISTORY_LIMIT:], ChatMessage(role="user", content=message)]:
        if not turns and item.role == "assistant":
            continue
        if turns and turns[-1][0] == item.role:
            turns[-1] = (item.role, f"{turns[-1][1]}\n\n{item.content}")
        else:
            turns.append((item.role, item.content))
    return turns


def _allowed(block_type: object, state: ChatState) -> bool:
    if state["off_topic"]:
        return False
    return block_type != "code_snippet" or "codeSnippet" in state["grounding"]


async def stream_response_with_blocks(state: ChatState, config: RunnableConfig) -> ChatState:
    """Make the one model call and emit text, validated blocks and follow-ups."""
    llm: ChatLLM = config["configurable"]["llm"]
    emit = get_stream_writer()
    parser = ReplyParser()
    sent_text = False

    async for chunk in llm.stream_text(
        build_system_prompt(state), build_turns(state.get("history", []), state["message"])
    ):
        for delta in parser.feed(chunk):
            sent_text = True
            emit(TextDeltaEvent(delta=delta))
    prose, tail = parser.finish()
    for delta in prose:
        sent_text = True
        emit(TextDeltaEvent(delta=delta))
    if not sent_text:
        raise RuntimeError("The model returned no text.")

    for raw in tail.blocks:
        raw_type = raw.get("type") if isinstance(raw, dict) else None
        if not _allowed(raw_type, state):
            logger.info("Dropped block of type %s (not allowed for this reply).", raw_type)
            continue
        block = validate_block(raw)
        if block is not None:
            emit(UIBlockEvent(block=block))

    defaults = list(_FOLLOW_UPS[state["topic"]])
    prompts = defaults if state["off_topic"] or not tail.follow_ups else tail.follow_ups
    emit(FollowUpsEvent(prompts=prompts))
    return {}


def build_chat_graph() -> Any:
    """Compile the two-node workflow."""
    graph = StateGraph(ChatState)
    graph.add_node("route_and_retrieve", route_and_retrieve)
    graph.add_node("stream_response_with_blocks", stream_response_with_blocks)
    graph.add_edge(START, "route_and_retrieve")
    graph.add_edge("route_and_retrieve", "stream_response_with_blocks")
    graph.add_edge("stream_response_with_blocks", END)
    return graph.compile()


chat_graph = build_chat_graph()
