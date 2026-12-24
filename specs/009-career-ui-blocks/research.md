# Research

| Decision | Rationale | Alternatives |
| :-- | :-- | :-- |
| Port `/portfolio` block markup | Requested visual inspiration; already Graphite Monochrome | New design |
| `z.strictObject`, non-empty strings and arrays | Mirrors the backend `extra="forbid"` contract (GL-64) | Lenient strip mode |
| Hand-written inline formatter | Matches `/portfolio`, no dependency, no HTML path | react-markdown |
| CSS grid-rows transition | `frontendv2` has no motion library | Adding `motion` |
