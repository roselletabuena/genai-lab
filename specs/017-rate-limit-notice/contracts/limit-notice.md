# Contract: LimitNotice component

`LimitNotice({ kind: "rate_limited" | "daily_cap", onOpenProfile(), onOpenProjects() })`

- Root: `role="alert"`, `data-testid="limit-notice"`, `data-kind`.
- Buttons: `limit-notice-profile` (Profile & Resume), `limit-notice-projects` (Projects).
- `daily_cap` copy contains "come back tomorrow"; both copies name both views.
