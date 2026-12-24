# Quickstart

```powershell
agent\.venv\Scripts\python -m pytest ai_services/tests -q
agent\.venv\Scripts\python -m ruff check ai_services
```

No AWS access is needed. Locally, leave `RATE_LIMIT_TABLE` empty to use the in-memory store. In production set `RATE_LIMIT_TABLE` and `TRUST_PROXY_HEADER=x-amzn-request-context`.
