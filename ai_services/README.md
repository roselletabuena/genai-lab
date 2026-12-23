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

## Chat Stream Frames

`POST /api/chat` streams `text_delta` frames, then `ui_block` frames, one `follow_ups` frame, and `done`. Blocks are validated against the union in `portfolio/blocks.py`; a malformed block is dropped and logged. Block content lives in `portfolio/services/portfolio_data.json`, copied from `frontend/lib/mockup/` and still containing placeholder values. Full contract: `specs/008-adaptive-ui-blocks-sse/contracts/api.md`.
