# Research: Grounded Live AI Replies per Lens

- **Reply format**: one streamed model call returns prose, then a `<<<BLOCKS>>>` marker, then one JSON object `{"blocks": [...], "followUps": [...]}`. Prose streams as it arrives (a held-back tail avoids splitting the marker); the JSON tail is parsed once at the end. Rejected: a second call for blocks (breaks the one-call rule), tool-calling (adds complexity for the same result).
- **Graph**: LangGraph `StateGraph` with `route_and_retrieve` (pure, no model) then `stream_response_with_blocks`. Events leave the node through the custom stream writer, so the router consumes `astream(stream_mode="custom")`.
- **Model client**: `langchain-aws` `ChatBedrockConverse`, built lazily so tests and startup never need credentials. Thinking disabled through `additional_model_request_fields`; no sampling parameters.
- **Credentials**: checked with the boto3 default chain in `get_llm()`; none found raises `LLMUnavailable`, mapped to 503 by an exception handler so CORS headers apply.
- **Before first token**: the router awaits the first graph event before creating the streaming response; any failure there is 503, later failures are an error event.
- **Off-topic**: rule-based check (an unrelated-task pattern with no portfolio keyword). The model is still called once, with decline instructions and no grounding; blocks are dropped server-side.
- **Code snippets**: allowed only when the grounding holds the dataset sample, which stops invented code in other replies.
