# Data Model

Table (`RATE_LIMIT_TABLE`): string key `pk`, TTL attribute `expiresAt` (epoch seconds), on-demand billing.

| Item | `pk` | Attributes |
| :-- | :-- | :-- |
| Visitor window | `visitor#<sha256(ip)>` | `hits` (list of request times in ms, at most the limit), `version` (number), `expiresAt` (last hit + window + 60 s) |
| Daily counter | `daily#<YYYY-MM-DD>` (UTC) | `count` (number), `expiresAt` (next 00:00 UTC + 1 day) |

Settings: `rate_limit_table` (empty), `rate_limit_per_visitor` (10), `rate_limit_window_seconds` (60), `daily_request_cap` (500), `trust_proxy_header` (empty).
