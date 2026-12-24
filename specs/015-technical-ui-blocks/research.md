# Research: Technical Adaptive Blocks

- **Decision**: Extend the existing closed Zod discriminated union in `adaptive-blocks.ts` with four strict schemas mirroring `ai_services/portfolio/blocks.py` (camelCase wire names, `strictObject`, non-empty strings, `min(1)` lists). Rationale: one registry, one parse path; persistence and stream already call `parseCareerBlock(s)`, so reload support needs no store change (no version bump). Alternative: a second union — rejected, duplicates dedupe/order logic.
- **Decision**: `toSafeHttpsUrl(url: unknown): string | undefined` exported from `adaptive-blocks.ts` (shared contract with GL-72). Parses with `new URL`, returns the original string only for protocol `https:`.
- **Decision**: Copy reuses `copyToClipboard` from `clipboard.ts` and the 2000 ms confirmation pattern of `CopyEmailButton`. Failure label "Copy failed" per owner decision.
- **Decision**: No syntax highlighting (owner). Plain `<pre><code>` in an `overflow-x-auto` container.
- **Decision**: Architecture pipeline is a flex row in an `overflow-x-auto` container with arrow separators; steps are an `<ol>`; empty steps hidden (owner). The Pydantic model requires `flowSteps` min 1, so an empty list is only defensive rendering.
- **Decision**: Trade-off table in an `overflow-x-auto` wrapper with `min-w` on the table so the page never widens.
- **Decision**: Rendering is by React text nodes only; no `dangerouslySetInnerHTML`.
