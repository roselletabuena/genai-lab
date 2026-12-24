# Data Model

**ChatState** (graph state): `message`, `persona`, `history` (as accepted), then set by `route_and_retrieve`: `topic` (`enterprise_search | experience | projects | general`), `project_ids: list[str]`, `grounding: dict`, `off_topic: bool`.

**Grounding**: a subset of `portfolio_data.json` keys (and matched projects). Empty when off-topic. Dataset values are never edited.

**Model reply**: prose, `<<<BLOCKS>>>`, JSON `{blocks: list[object], followUps: list[str]}`. Blocks are validated by `validate_block`; follow-ups are trimmed, non-empty, capped at 4, else replaced by topic defaults.

**Stream events**: unchanged (`TextDeltaEvent`, `UIBlockEvent`, `FollowUpsEvent`, `DoneEvent`, `ErrorEvent`).

**Settings (new)**: `bedrock_model_id` (`us.anthropic.claude-haiku-5-5`), `llm_max_output_tokens` (1500), `aws_region` (`us-east-1`).
