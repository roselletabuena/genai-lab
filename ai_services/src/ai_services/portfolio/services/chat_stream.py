"""Deterministic topic- and lens-aware reply planner for the portfolio chat API.

This module is the single seam where future LangGraph / LLM orchestration
(`1.6 BE`) will replace the planner without changing FastAPI routing,
Pydantic validation, or SSE framing. Blocks are returned as raw dicts: the
router validates each one before emitting it.
"""

import asyncio
import json
import re
from collections.abc import AsyncIterator
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal
from uuid import uuid4

from ai_services.portfolio.schemas import ChatRequest, Persona

Topic = Literal["enterprise_search", "experience", "projects", "general"]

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

_PROSE: dict[Topic, dict[Persona, tuple[str, ...]]] = {
    "enterprise_search": {
        "recruiter": (
            "Roselle designed a permission-aware enterprise search assistant: ",
            "it answers from internal documentation while respecting document access. ",
            "The design, its trade-offs, and the skills behind it are below.",
        ),
        "developer": (
            "The stack combines BM25 and vector retrieval with pre-query access filters, ",
            "merges results with Reciprocal Rank Fusion, and streams cited answers. ",
            "Here are the data flow, the trade-offs, and the typed UI pattern.",
        ),
        "client": (
            "Teams lose hours hunting through scattered documents. ",
            "This assistant gives cited answers while keeping restricted information restricted. ",
            "Here is how it works and what it protects.",
        ),
    },
    "experience": {
        "recruiter": (
            "Here is a concise career summary: ",
            "senior software engineering across AWS serverless, enterprise search, ",
            "and applied generative AI, with impact and certifications below.",
        ),
        "developer": (
            "Here is the engineering progression: ",
            "full-stack TypeScript, then AWS serverless systems and applied GenAI. ",
            "Each role lists its production stack and technical deliverables.",
        ),
        "client": (
            "In plain terms: Roselle helps teams modernise cloud platforms ",
            "and ship practical AI features they can depend on. ",
            "Here are the outcomes and where they came from.",
        ),
    },
    "projects": {
        "recruiter": (
            "These flagship projects show production-ready AI work: ",
            "knowledge search, developer automation, and this portfolio, ",
            "with the skills each one draws on.",
        ),
        "developer": (
            "Each project solves a real production constraint. ",
            "Below are the project cards, the adaptive UI runtime flow, ",
            "and the schema registry pattern behind it.",
        ),
        "client": (
            "Each of these solves a concrete operational problem: ",
            "finding knowledge, lowering cloud cost, and removing repetitive work.",
        ),
    },
    "general": {
        "recruiter": (
            "Here is a concise recruiter-focused summary: ",
            "Roselle designs and delivers production AWS cloud architectures, ",
            "full-stack TypeScript/Python services, and reliable AI systems.",
        ),
        "developer": (
            "Here is a developer-focused walkthrough: ",
            "Roselle builds serverless AWS systems using Lambda, DynamoDB, S3, and Bedrock, ",
            "backed by typed FastAPI and Fastify APIs with automated test gates.",
        ),
        "client": (
            "Here is a founder/client-focused overview: ",
            "Roselle turns complex engineering ideas into shipped, maintainable products ",
            "with pragmatic architecture, clear milestones, and measurable outcomes.",
        ),
    },
}

_BLOCKS: dict[Topic, dict[Persona, tuple[str, ...]]] = {
    "enterprise_search": {
        "recruiter": ("search_diagram", "search_tradeoffs", "skills"),
        "developer": ("search_diagram", "search_tradeoffs", "code"),
        "client": ("search_diagram", "search_tradeoffs", "search_metrics"),
    },
    "experience": {
        "recruiter": ("experience_metrics", "timeline", "skills"),
        "developer": ("timeline", "skills"),
        "client": ("experience_metrics", "timeline"),
    },
    "projects": {
        "recruiter": ("projects", "skills"),
        "developer": ("projects", "portfolio_diagram", "code"),
        "client": ("projects", "project_metrics"),
    },
    "general": {
        "recruiter": ("skills",),
        "developer": ("skills",),
        "client": ("skills",),
    },
}

_BLOCK_CONTENT: dict[str, tuple[str, dict[str, Any]]] = {
    "experience_metrics": ("impact_metrics", _DATA["experienceMetrics"]),
    "project_metrics": ("impact_metrics", _DATA["projectMetrics"]),
    "search_metrics": ("impact_metrics", _DATA["searchMetrics"]),
    "timeline": (
        "experience_timeline",
        {"title": "Career Timeline", "roles": _DATA["experienceRoles"]},
    ),
    "projects": (
        "project_cards",
        {"title": "Featured AI & Cloud Projects", "projects": _DATA["projects"]},
    ),
    "search_diagram": ("architecture_diagram", _DATA["searchDiagram"]),
    "portfolio_diagram": ("architecture_diagram", _DATA["portfolioDiagram"]),
    "search_tradeoffs": ("tradeoff_matrix", _DATA["searchTradeoffs"]),
    "skills": (
        "skills_certs",
        {
            "title": "Skills & AWS Certifications",
            "groups": _DATA["skillGroups"],
            "certifications": _DATA["certifications"],
        },
    ),
    "code": ("code_snippet", _DATA["codeSnippet"]),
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


@dataclass(frozen=True)
class ReplyPlan:
    """Prose chunks, unvalidated blocks, and follow-up prompts for one reply."""

    chunks: tuple[str, ...]
    blocks: tuple[Any, ...]
    follow_ups: tuple[str, ...]


def detect_topic(message: str) -> Topic:
    """Pick the single topic of a question by fixed precedence."""
    lowered = message.lower()
    return next(
        (topic for topic, pattern in _TOPIC_PATTERNS if pattern.search(lowered)),
        "general",
    )


def plan_reply(request: ChatRequest) -> ReplyPlan:
    """Choose the reply for the question's topic and the visitor's lens."""
    topic = detect_topic(request.message)
    blocks = []
    for name in _BLOCKS[topic][request.persona]:
        block_type, content = _BLOCK_CONTENT[name]
        blocks.append({**content, "type": block_type, "id": f"{block_type}-{uuid4().hex}"})
    return ReplyPlan(
        chunks=_PROSE[topic][request.persona],
        blocks=tuple(blocks),
        follow_ups=_FOLLOW_UPS[topic],
    )


async def iter_reply_chunks(
    plan: ReplyPlan,
    chunk_delay_seconds: float = 0.0,
) -> AsyncIterator[str]:
    """Yield the plan's prose incrementally."""
    for chunk in plan.chunks:
        if chunk_delay_seconds > 0:
            await asyncio.sleep(chunk_delay_seconds)
        yield chunk
