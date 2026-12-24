# Data Model: Technical Blocks (wire shapes, camelCase)

| Block `type`           | Fields                                                                                                                                                                                                           |
| :--------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `project_cards`        | `id`, `title?`, `projects[1..]`: `id`, `name`, `tagline`, `description`, `category` (`GenAI`\|`Cloud & AWS`\|`Automation`\|`Search`), `stack[1..]`, `status`, `githubUrl?`, `demoLabel?`, `architectureSummary?` |
| `architecture_diagram` | `id`, `title`, `subtitle`, `nodes[1..]`: `id`, `label`, `sublabel`, `layer` (`client`\|`edge`\|`compute`\|`ai`\|`data`); `flowSteps[1..]`: `step` (int), `title`, `detail`; `scalabilityNotes[1..]?`             |
| `tradeoff_matrix`      | `id`, `title`, `chosenHeader`, `alternativeHeader`, `rows[1..]`: `dimension`, `chosen`, `alternative`, `rationale`                                                                                               |
| `code_snippet`         | `id`, `title`, `language`, `filename`, `code`, `caption?`                                                                                                                                                        |

All strings non-empty; unknown keys rejected. Source of truth: `ai_services/src/ai_services/portfolio/blocks.py`.
