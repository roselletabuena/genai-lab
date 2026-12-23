# Quickstart

```powershell
uv venv .venv; uv pip install -e "ai_services/[dev]" --python .venv/Scripts/python.exe
.venv/Scripts/python.exe -m pytest ai_services/tests
.venv/Scripts/uvicorn.exe ai_services.portfolio.main:app --port 8000
curl -N -X POST http://localhost:8000/api/chat -H "Content-Type: application/json" -d '{"message":"Explain your enterprise search architecture.","persona":"developer"}'
```
