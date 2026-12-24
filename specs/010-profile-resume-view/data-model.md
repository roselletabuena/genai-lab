# Data Model: Profile & Resume View

## PortfolioProfile

| Field | Type | Rule |
| --- | --- | --- |
| `name` | string | Non-empty |
| `bio` | string | Non-empty, verified |
| `email` | string | `hello@roselle.dev` |
| `githubUrl` | string | `https://` URL |
| `roles` | `ExperienceTimelineData["roles"]` | May be empty; each entry complete per the career schema |
| `skillGroups` | `SkillsCertsData["groups"]` | May be empty; each group has at least one item |
| `certifications` | `SkillsCertsData["certifications"]` | May be empty; each entry complete |

No string value may contain a placeholder marker (`placeholder`, `mock`, `lorem`, `tbd`, `todo`,
`xxx`, `*`).

## View state

`chat` (initial) ⇄ `profile`. "Chat", a recent chat, or "Ask AI about my experience" return to `chat`.

## Copy state

`idle` → `copied` or `failed` → `idle` after 2000 ms. A new click restarts the timer.
