#!/bin/sh
# Lambda entrypoint for the AWS Lambda Web Adapter (handler: run.sh).
# The adapter forwards requests to this server and, with
# AWS_LWA_INVOKE_MODE=response_stream, streams the response to the Function URL.
export PYTHONPATH="${LAMBDA_TASK_ROOT:-.}/src:${PYTHONPATH:-}"
exec python -m uvicorn ai_services.portfolio.main:app --host 0.0.0.0 --port "${PORT:-8080}"
