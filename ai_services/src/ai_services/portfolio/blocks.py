"""Pydantic v2 contracts for the seven Adaptive UI blocks.

Field names on the wire follow the web client contract in
`frontend/lib/mockup/types.ts`.
"""

import logging
from typing import Annotated, Literal, get_args

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, ValidationError
from pydantic.alias_generators import to_camel

logger = logging.getLogger(__name__)

Text = Annotated[str, Field(min_length=1)]
TextList = Annotated[list[Text], Field(min_length=1)]


class _BlockModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, extra="forbid", strict=True)


class ImpactMetric(_BlockModel):
    label: Text
    value: Text
    detail: Text
    is_placeholder: bool | None = None


class ImpactMetricsBlock(_BlockModel):
    type: Literal["impact_metrics"]
    id: Text
    title: Text | None = None
    footnote: Text | None = None
    metrics: Annotated[list[ImpactMetric], Field(min_length=1)]


class TimelineRole(_BlockModel):
    id: Text
    role: Text
    company: Text
    period: Text
    location: Text
    summary: Text
    highlights: TextList
    technologies: TextList


class ExperienceTimelineBlock(_BlockModel):
    type: Literal["experience_timeline"]
    id: Text
    title: Text | None = None
    roles: Annotated[list[TimelineRole], Field(min_length=1)]


class ProjectCard(_BlockModel):
    id: Text
    name: Text
    tagline: Text
    description: Text
    category: Literal["GenAI", "Cloud & AWS", "Automation", "Search"]
    stack: TextList
    status: Text
    github_url: Text | None = None
    demo_label: Text | None = None
    architecture_summary: Text | None = None


class ProjectCardsBlock(_BlockModel):
    type: Literal["project_cards"]
    id: Text
    title: Text | None = None
    projects: Annotated[list[ProjectCard], Field(min_length=1)]


class ArchitectureNode(_BlockModel):
    id: Text
    label: Text
    sublabel: Text
    layer: Literal["client", "edge", "compute", "ai", "data"]


class ArchitectureFlowStep(_BlockModel):
    step: int
    title: Text
    detail: Text


class ArchitectureDiagramBlock(_BlockModel):
    type: Literal["architecture_diagram"]
    id: Text
    title: Text
    subtitle: Text
    nodes: Annotated[list[ArchitectureNode], Field(min_length=1)]
    flow_steps: Annotated[list[ArchitectureFlowStep], Field(min_length=1)]
    scalability_notes: TextList | None = None


class TradeoffRow(_BlockModel):
    dimension: Text
    chosen: Text
    alternative: Text
    rationale: Text


class TradeoffMatrixBlock(_BlockModel):
    type: Literal["tradeoff_matrix"]
    id: Text
    title: Text
    chosen_header: Text
    alternative_header: Text
    rows: Annotated[list[TradeoffRow], Field(min_length=1)]


class SkillItem(_BlockModel):
    name: Text
    level: Literal["Core", "Production", "Exploring"]


class SkillGroup(_BlockModel):
    category: Text
    items: Annotated[list[SkillItem], Field(min_length=1)]


class Certification(_BlockModel):
    name: Text
    issuer: Text
    year: Text
    badge_code: Text


class SkillsCertsBlock(_BlockModel):
    type: Literal["skills_certs"]
    id: Text
    title: Text | None = None
    groups: Annotated[list[SkillGroup], Field(min_length=1)]
    certifications: Annotated[list[Certification], Field(min_length=1)]


class CodeSnippetBlock(_BlockModel):
    type: Literal["code_snippet"]
    id: Text
    title: Text
    language: Text
    filename: Text
    code: Text
    caption: Text | None = None


_BLOCK_MODELS = (
    ImpactMetricsBlock
    | ExperienceTimelineBlock
    | ProjectCardsBlock
    | ArchitectureDiagramBlock
    | TradeoffMatrixBlock
    | SkillsCertsBlock
    | CodeSnippetBlock
)
UIBlock = Annotated[_BLOCK_MODELS, Field(discriminator="type")]

_ADAPTER: TypeAdapter[UIBlock] = TypeAdapter(UIBlock)
_KNOWN_TYPES = frozenset(
    get_args(model.model_fields["type"].annotation)[0] for model in get_args(_BLOCK_MODELS)
)


def validate_block(raw: object) -> UIBlock | None:
    """Return the validated block, or `None` (and log why) when it is malformed.

    Logs carry error types and field locations only, never block values or
    unrecognised keys.
    """
    try:
        return _ADAPTER.validate_python(raw)
    except ValidationError as exc:
        declared = raw.get("type") if isinstance(raw, dict) else None
        block_type = declared if isinstance(declared, str) and declared in _KNOWN_TYPES else None
        problems = [
            (
                error["type"],
                error["loc"][:-1] if error["type"] == "extra_forbidden" else error["loc"],
            )
            for error in exc.errors(include_input=False, include_url=False, include_context=False)
        ]
        logger.warning(
            "Dropped malformed UI block (type=%s): %s", block_type or "unknown", problems
        )
        return None
