# Quickstart

```powershell
agent\.venv\Scripts\python -m pytest ai_services/tests -q
agent\.venv\Scripts\python -m ruff check ai_services
```

Tests need no AWS credentials. To try a live reply, set `AWS_REGION` and standard AWS credentials (or a profile) with Bedrock access to the model in `BEDROCK_MODEL_ID`, then run `uvicorn ai_services.portfolio.main:app` and POST to `/api/chat`.
