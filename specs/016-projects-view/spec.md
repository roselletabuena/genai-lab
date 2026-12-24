# Feature Specification: Projects View with Contextual Chat

**Feature Branch**: `bot/GL-72-1-5b-fe-portfolio-browse-filterable-proj`

**Created**: 2026-12-24

**Status**: Ready

**Jira Key**: [GL-72](https://the-three-devsketeers.atlassian.net/browse/GL-72)

**Jira Reference**: GL-72 — 1.5b FE (Parent Epic: GL-59; Builds on: GL-69 streaming, GL-71 technical blocks and safe links)

**Input**: Jira GL-72 plus the owner decision of 2026-12-24 to build with sample data.

## Clarifications

### Session 2026-12-24

- Q: Which projects are shown? → A: The four sample projects from the API's portfolio dataset (same id, name, category, stack). They are replaced with verified ones before launch.
- Q: Do sample projects have repository links? → A: No. No card shows a link until verified projects supply one.
- Q: Which persona starts the walkthrough? → A: The lens active in the sidebar.
- Q: Is the selected filter kept after leaving the view? → A: No. It resets to All each time the view opens.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Filter projects by domain (Priority: P1)

A visitor opens Projects from the sidebar and narrows the cards by domain.

**Independent Test**: Open Projects, pick a category, then All.

**Acceptance Scenarios**:

1. **Given** Projects is open, **When** the visitor picks a category pill, **Then** only projects in that category show and the pill is marked selected.
2. **Given** a category is selected, **When** the visitor picks All, **Then** every project shows again.

### User Story 2 - Walk through a project in chat (Priority: P1)

A visitor starts an architecture conversation about a project from its card.

**Acceptance Scenarios**:

1. **Given** a project card, **When** the visitor chooses Walk through in Chat, **Then** the workspace switches to Chat, opens a new thread under the active lens and streams a reply to "Walk me through the architecture of <project name>".

### User Story 3 - Open the repository safely (Priority: P2)

**Acceptance Scenarios**:

1. **Given** a project has an https repository address, **When** its card renders, **Then** a link opens it in a new tab with no opener or referrer.
2. **Given** a project has no address or a non-https one, **Then** no link shows.

### Edge Cases

- A category with no projects is still offered but shows an empty-state message.
- Leaving a streaming chat for Projects keeps the stream running; the walkthrough then replaces it (partial reply saved).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The sidebar MUST offer a Projects view beside Chat and Profile & Resume, also when collapsed.
- **FR-002**: The view MUST show filter pills All, GenAI, Search, Cloud & AWS and Automation; All is selected on open.
- **FR-003**: Selecting a pill MUST show only projects of that category; All MUST show every project.
- **FR-004**: Each card MUST show name, category and stack.
- **FR-005**: Each card MUST offer Walk through in Chat, which sends the prompt `Walk me through the architecture of ${name}` as a new thread under the active lens.
- **FR-006**: A repository link MUST render only for an https address, with a new tab and `noopener noreferrer`.
- **FR-007**: The project list MUST hold exactly the four sample projects, each with one category, and no repository address.

### Key Entities

- **Project**: id, name, category (one of four), stack, optional repository address.

## Success Criteria _(mandatory)_

- **SC-001**: A visitor reaches a filtered list in two clicks.
- **SC-002**: Every scenario above is covered by an automated test.
- **SC-003**: The view fits a 375px screen without sideways scrolling.

## Assumptions

- The sample projects are placeholders and carry a TODO until verified ones arrive; profile name, bio, roles, skills and certifications are unchanged.
