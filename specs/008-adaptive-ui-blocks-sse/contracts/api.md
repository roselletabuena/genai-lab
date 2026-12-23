# Contract: `POST /api/chat` additions

Request and error behaviour are unchanged from `specs/004-portfolio-sse-chat/contracts/api.md`.

Frame order on success:

```text
data: {"type":"text_delta","delta":"..."}        (1 or more)
data: {"type":"ui_block","block":{"type":"...","id":"...", ...}}   (0 or more; 0 only if all are invalid)
data: {"type":"follow_ups","prompts":["..."]}    (exactly 1, 1-4 prompts)
data: {"type":"done"}
```

| topic | recruiter | developer | client |
| :-- | :-- | :-- | :-- |
| enterprise search | diagram, matrix, skills | diagram, matrix, code | diagram, matrix, metrics |
| experience | metrics, timeline, skills | timeline, skills | metrics, timeline |
| projects | cards, skills | cards, diagram, code | cards, metrics |
| general | skills | skills | skills |
