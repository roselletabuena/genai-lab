# Data Model

All blocks: `type`, `id`. Field names follow `frontend/lib/mockup/types.ts` (camelCase on the wire). Required strings and lists are non-empty; `?` marks optional (omitted when absent).

| type | fields |
| :-- | :-- |
| impact_metrics | title?, footnote?, metrics[label, value, detail, isPlaceholder?] |
| experience_timeline | title?, roles[id, role, company, period, location, summary, highlights[], technologies[]] |
| project_cards | title?, projects[id, name, tagline, description, category, stack[], status, githubUrl?, demoLabel?, architectureSummary?] |
| architecture_diagram | title, subtitle, nodes[id, label, sublabel, layer], flowSteps[step, title, detail], scalabilityNotes? |
| tradeoff_matrix | title, chosenHeader, alternativeHeader, rows[dimension, chosen, alternative, rationale] |
| skills_certs | title?, groups[category, items[name, level]], certifications[name, issuer, year, badgeCode] |
| code_snippet | title, language, filename, code, caption? |

Enums: category `GenAI | Cloud & AWS | Automation | Search`; layer `client | edge | compute | ai | data`; level `Core | Production | Exploring`.
