# Data Model

Field names follow `ai_services/portfolio/blocks.py` (camelCase on the wire).

- `impact_metrics`: id, title?, footnote?, metrics[1+]{label, value, detail, isPlaceholder?}
- `experience_timeline`: id, title?, roles[1+]{id, role, company, period, location, summary, highlights[1+], technologies[1+]}
- `skills_certs`: id, title?, groups[1+]{category, items[1+]{name, level: Core|Production|Exploring}}, certifications[1+]{name, issuer, year, badgeCode}

Stored message: existing fields plus `blocks?: CareerBlock[]`.
