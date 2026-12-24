# Data Model: Friendly Rate-Limit Notice

No new stored data. The transient `error` field on a runtime assistant message (`ChatError`, kinds `rate_limited` | `daily_cap`) selects the notice. `ChatStore` already strips it, so it is never persisted.
