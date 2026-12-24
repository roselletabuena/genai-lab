# AI Services (`ai_services/`)

Python **FastAPI** monorepo package for AI Lambda services with Python 3.12+, `uv`, `ruff`, and `pytest`.

---

## Layout

```text
ai_services/
├── pyproject.toml
├── src/
│   └── ai_services/
│       ├── portfolio/    # Portfolio AI FastAPI Lambda entrypoint (ai_services.portfolio.main:app)
│       └── shared/       # Shared config, clients, and schemas across Lambdas
└── tests/
```

---

## Quickstart & Python Environment Setup

Requires Python **3.12+** and [`uv`](https://docs.astral.sh/uv/).

```powershell
# 1. Create the virtual environment (Python 3.12)
uv venv ai_services/.venv --python 3.12

# 2. Install package and dev dependencies in editable mode
uv pip install -e "ai_services/[dev]" --python ai_services/.venv/Scripts/python.exe

# 3. Copy environment configuration
Copy-Item ai_services/.env.example ai_services/.env
```

---

## Running Locally

```powershell
ai_services/.venv/Scripts/uvicorn.exe ai_services.portfolio.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

---

## Testing & Linting

```powershell
# Run pytest
ai_services/.venv/Scripts/pytest.exe ai_services/tests -v

# Run ruff linter
ai_services/.venv/Scripts/ruff.exe check ai_services/
```

---

## Chat Workflow (LangGraph + Bedrock)

`POST /api/chat` runs a two-node LangGraph workflow (`portfolio/services/chat_graph.py`):

1. `route_and_retrieve` picks the topic, matches project names or ids, and selects grounding from `portfolio_data.json`. It makes no model call.
2. `stream_response_with_blocks` makes the one model call (Claude on Amazon Bedrock via `langchain-aws`), streams the prose, validates each block with `validate_block` (invalid blocks are dropped and logged), then sends the follow-ups.

An off-topic request still makes the one model call, with decline-and-redirect instructions and no grounding; its blocks are dropped. Only the last 8 history messages reach the model. The time to first token is logged per request (duration only, never message content).

If no AWS credentials resolve, or Bedrock rejects the call before the first token, the response is HTTP 503 `{"error": "llm_unavailable"}`; `GET /health` works without credentials.

### Configuration

| Variable                    | Default                         | Purpose                                                                                                                                 |
| :-------------------------- | :------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------- |
| `BEDROCK_MODEL_ID`          | `us.anthropic.claude-haiku-5-5` | Bedrock model or inference profile                                                                                                      |
| `LLM_MAX_OUTPUT_TOKENS`     | `1500`                          | Output token cap                                                                                                                        |
| `AWS_REGION`                | `us-east-1`                     | Bedrock region (Lambda provides it)                                                                                                     |
| `CORS_ORIGINS`              | roselle.dev origins, localhost  | Allowed origins                                                                                                                         |
| `RATE_LIMIT_TABLE`          | empty                           | DynamoDB counter table (key `pk`, TTL `expiresAt`); empty means in-memory in development/test only, otherwise 503                       |
| `RATE_LIMIT_PER_VISITOR`    | `10`                            | Requests per visitor per window                                                                                                         |
| `RATE_LIMIT_WINDOW_SECONDS` | `60`                            | Sliding window length                                                                                                                   |
| `DAILY_REQUEST_CAP`         | `500`                           | Requests accepted per UTC day, all visitors                                                                                             |
| `TRUST_PROXY_HEADER`        | empty                           | Header with JSON `http.sourceIp` (production: `x-amzn-request-context`); empty uses the client address. `X-Forwarded-For` is never read |

Credentials use the standard AWS chain. Thinking is sent as disabled and no `temperature`, `top_p` or `top_k` is sent. Tests override `get_llm` with `FakeLLM` (`tests/portfolio/conftest.py`), so they need no credentials or network.

### TODO: sample data

> **TODO**: `portfolio_data.json` holds **sample data** (placeholder values stay marked in the JSON). Owner decision 2026-12-24: build on it as is. It must be replaced with verified content before the site goes live; the site cannot go live while sample content remains.

## Chat Stream Frames

`POST /api/chat` streams `text_delta` frames, then `ui_block` frames, one `follow_ups` frame, and `done`. Blocks are validated against the union in `portfolio/blocks.py`; a malformed block is dropped and logged. Block content lives in `portfolio/services/portfolio_data.json`, copied from `frontend/lib/mockup/` and still containing placeholder values. Full contract: `specs/008-adaptive-ui-blocks-sse/contracts/api.md`.

## Rate Limits

`POST /api/chat` checks, after body validation and before the model: the per-visitor sliding window (429 `rate_limit_exceeded`, `Retry-After`), then the daily cap (429 `daily_cap_reached`, `Retry-After` until 00:00 UTC). A counter-store failure is 503 `llm_unavailable`. Visitors are keyed by the SHA-256 of their address. The DynamoDB table (`PortfolioChatLimits-${Environment}`) is defined in infrastructure by the deploy story; see `specs/012-portfolio-chat-rate-limits/`.

---

## Deployment (roselle.dev)

> **Launch blocker**: do not point roselle.dev at this stack until `ai_services/src/ai_services/portfolio/services/portfolio_data.json` and `frontendv2/src/lib/portfolio-data.ts` hold verified content. Both currently contain sample data and placeholder markers; this story changes neither. The live-site checks (HTTPS, streaming, desktop and mobile smoke test, production limits, no placeholder content) are done by the site owner after deployment.

### Architecture

- **Frontend**: `frontendv2` on Vercel at `https://roselle.dev` (project root `frontendv2`). Set `NEXT_PUBLIC_API_BASE_URL` to the Function URL **without a trailing slash**.
- **Backend**: this package on AWS Lambda (Python 3.12) behind a streaming Function URL (`AuthType: NONE`, `InvokeMode: RESPONSE_STREAM`). The browser calls it directly.
- **Adapter**: the AWS Lambda Web Adapter runs `run.sh` (uvicorn) with `AWS_LWA_INVOKE_MODE=response_stream`. Do not use a buffering adapter such as Mangum, which would deliver the reply all at once.
- **CORS**: configured only in FastAPI through `CORS_ORIGINS=https://roselle.dev,https://www.roselle.dev`. Do not also set `Cors` on the Function URL: duplicate headers make browsers reject the response.
- **Function role**: `bedrock:InvokeModel` and `bedrock:InvokeModelWithResponseStream` on the model and its inference profile, plus DynamoDB read and write on the limits table only.
- **Region**: deploy in `us-east-1`. `AWS_REGION` is reserved by Lambda; never set it in the template.

### Function environment

`BEDROCK_MODEL_ID`, `LLM_MAX_OUTPUT_TOKENS`, `CORS_ORIGINS`, `RATE_LIMIT_TABLE` (reference to the limits table), `RATE_LIMIT_PER_VISITOR`, `RATE_LIMIT_WINDOW_SECONDS`, `DAILY_REQUEST_CAP`, and `TRUST_PROXY_HEADER=x-amzn-request-context`. See the configuration table above and `.env.example`.

### Packaging

`requirements.txt` lists the runtime dependencies and `run.sh` is the Lambda entrypoint. A push to `main` must not deploy `ai_services`; it deploys only when the backend workflow is started by hand.

### Owner checklist

1. Vercel project with root `frontendv2`, `NEXT_PUBLIC_API_BASE_URL` set, DNS for `roselle.dev` pointed at Vercel.
2. AWS: Bedrock access for Claude Haiku 5.5 and a deploy IAM user that can create DynamoDB tables; add the deploy secrets to GitHub.
3. Replace sample content with verified content.
4. Run the backend workflow manually, then check `GET /health` returns 200, a chat reply streams, and the 11th request in a minute (with forged `X-Forwarded-For` and `x-amzn-request-context`) returns 429.
