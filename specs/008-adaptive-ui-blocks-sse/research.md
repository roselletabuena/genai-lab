# Research

- **Wire naming**: camelCase aliases. Rationale: `frontend/lib/mockup/types.ts` is the client contract. Rejected: snake_case, which would force a client mapping layer.
- **Union**: `Field(discriminator="type")` with `extra="forbid"` and `strict=True`. Rejected: lax mode, which would coerce wrong types into a "valid" block.
- **Where to validate**: in the router, per block, from raw dicts, so one bad block cannot fail the stream. Rejected: building model instances in the planner, where one error would abort the whole plan.
- **Logging**: error type and location only; never input values.
- **Content source**: copied from `frontend/lib/mockup/`, placeholders kept. The Python service cannot import TypeScript. Verified data replaces it later.
