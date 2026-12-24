# Research: Profile & Resume View

## Where the profile data comes from

- **Decision**: A new `portfolio-data.ts` holding only verified facts: name, the bio published on the
  current home page, `https://github.com/roselletabuena`, `hello@roselle.dev`, and empty lists for
  roles, skill groups and certifications.
- **Rationale**: Every role, skill and certification in `frontend/lib/mockup/mockPortfolioData.ts` and
  `ai_services/.../portfolio_data.json` is marked "Mock Placeholder" or "Active (Placeholder)".
- **Alternatives considered**: Copying the mock data without its labels (would publish invented
  history); reading the Python JSON at runtime (same content, and couples the frontend to another
  service).

## View switching

- **Decision**: Local state in `PortfolioChatWorkspace` (`"chat" | "profile"`).
- **Rationale**: Chat messages, draft and stream live in that component, so they survive a switch.
- **Alternatives considered**: A `/profile` route (unmounts the chat and aborts streaming; deep links
  are out of scope).

## Starting the new thread

- **Decision**: `submitMessage` takes a `newThread` option that aborts the current stream, clears the
  thread refs and the active thread, and sends an empty history.
- **Rationale**: One send path. Calling a reset and then `submitMessage` would read stale `messages`
  from the closure and append to the old thread.

## Reusing the career blocks

- **Decision**: Pass dataset lists to `ExperienceTimelineBlock` and `SkillsCertsBlock` without a title,
  so the chat card header (which prints the block kind) is not shown.
- **Rationale**: Same presentation as chat with no duplicate components.

## Copy feedback

- **Decision**: A small `copyToClipboard(text, clipboard)` returning a boolean; the button holds
  `idle | copied | failed` for 2 seconds.
- **Rationale**: Unit-testable without a DOM; a refused or missing clipboard never reads as success.
