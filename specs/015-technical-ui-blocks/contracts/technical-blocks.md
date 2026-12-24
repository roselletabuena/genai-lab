# Contract: technical `ui_block` payloads

Frame: `data: {"type":"ui_block","block":{...}}` where `block.type` is one of `project_cards`, `architecture_diagram`, `tradeoff_matrix`, `code_snippet` (plus the three career kinds). Shapes: see `../data-model.md`.

Client exports (`frontendv2/src/features/portfolio-chat/adaptive-blocks.ts`):

- `parseCareerBlock(raw) / parseCareerBlocks(raw)`: now accept the four technical kinds; invalid blocks return `null` / are dropped.
- `toSafeHttpsUrl(url: unknown): string | undefined`: the URL only if it parses with protocol `https:`. Anchors render only with a value, with `target="_blank" rel="noopener noreferrer"`.

Storage: `roselle-chat-store` stays at version 1; blocks are validated per block on load.
