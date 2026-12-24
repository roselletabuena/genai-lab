# Feature Specification: Profile & Resume View

**Feature Branch**: `feat/GL-66-profile-resume-view`

**Created**: 2026-12-24

**Status**: Ready

**Jira Reference**: [GL-66](https://the-three-devsketeers.atlassian.net/browse/GL-66) — 1.5a FE (Parent Epic: GL-59; Blocked by: GL-62 done, GL-65 done; Blocks: GL-74)

**Input**: Jira GL-66, plus the owner's decision to build the view now and add the remaining career content later.

## Clarifications

### Session 2026-12-24

- Q: Where does the verified career content come from? → A (owner): Build now, fill later. Show only facts that are already verified; a section with no verified content is left out. Nothing is invented or shown as a placeholder.
- Q: Which email address does the copy button give? → A (owner): `hello@roselle.dev`.
- Q: Which question and audience lens does "Ask AI about my experience" use? → A: The existing career-overview question, under the lens the visitor already has selected.
- Q: What happens if a reply is still arriving when the visitor selects "Ask AI about my experience"? → A: It stops, exactly as when the visitor opens another conversation; text already received stays saved in the earlier conversation.
- Q: How does the visitor get back from Profile & Resume to the conversation? → A: A "Chat" entry sits next to "Profile & Resume" in the sidebar; opening a recent chat also returns. The conversation and unsent draft are unchanged.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Browse the profile and resume (Priority: P1)

A recruiter who prefers browsing opens Profile & Resume from the sidebar and reads Roselle's bio, GitHub link, experience timeline, skills and AWS certifications.

**Why this priority**: It is the core of the story: qualifications without having to ask questions.

**Independent Test**: Open Profile & Resume from the sidebar and confirm every section with verified content appears.

**Acceptance Scenarios**:

1. **Given** the workspace is open, **When** the visitor selects "Profile & Resume" in the sidebar, **Then** the view shows the verified bio and GitHub link, plus the experience timeline, skills and certifications that have verified content.
2. **Given** a timeline is shown, **When** the visitor selects a collapsed role, **Then** it expands to show its details.
3. **Given** a section has no verified content, **When** the view opens, **Then** neither the section nor its heading appears.
4. **Given** the view is open, **When** the visitor selects "Chat", **Then** the earlier conversation and unsent draft are shown unchanged.

### User Story 2 - Copy the email address in one click (Priority: P1)

The visitor copies Roselle's email address to reach out.

**Why this priority**: Contact is the outcome the epic measures.

**Independent Test**: Select the email button and paste.

**Acceptance Scenarios**:

1. **Given** Profile & Resume is open, **When** the visitor selects the email button, **Then** the address is copied and the button reads "Copied email" for about two seconds before returning to its first label.
2. **Given** the browser refuses to copy, **When** the visitor selects the button, **Then** it does not claim success and the address stays visible to copy by hand.

### User Story 3 - Ask AI about the experience (Priority: P2)

The visitor moves from reading the resume to a fresh conversation about it.

**Why this priority**: It connects browsing back to the conversational portfolio.

**Independent Test**: Select "Ask AI about my experience" and confirm a new conversation starts with the career question.

**Acceptance Scenarios**:

1. **Given** Profile & Resume is open, **When** the visitor selects "Ask AI about my experience", **Then** the chat is shown with a new conversation, the career-overview question is sent and the reply streams in.
2. **Given** an earlier conversation exists, **When** the visitor selects the button, **Then** the earlier conversation stays unchanged in recent chats and is not sent along with the new question.

### Edge Cases

- No roles, skills or certifications are verified yet: the view still shows the name, bio, GitHub link and both actions.
- Only skills or only certifications exist: only that part appears, with no empty heading.
- The email button is selected repeatedly: the confirmation stays for about two seconds after the last selection.
- The visitor leaves the view while the confirmation is showing: nothing errors.
- "Ask AI about my experience" is selected twice quickly: the question is sent once.
- The reply to the career question fails: the chat shows its usual error message.
- Narrow (mobile) screens: the sidebar drawer closes after choosing an entry and the view has no horizontal scrolling.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The sidebar MUST offer "Profile & Resume" and "Chat" entries, in the expanded, collapsed and mobile forms, and MUST show which one is current.
- **FR-002**: The view MUST show Roselle's name, verified bio and a GitHub link that opens in a new tab without giving that page access to this one.
- **FR-003**: The view MUST show the experience timeline, skills and AWS certifications in the same presentation as the chat's career blocks, including one-role-at-a-time expansion.
- **FR-004**: All profile facts MUST come from one owner-maintained dataset.
- **FR-005**: The view MUST show no placeholder, sample or estimated content, and MUST omit any section that has no verified content.
- **FR-006**: The email button MUST copy `hello@roselle.dev` and read "Copied email" for about two seconds; the change MUST be announced to assistive technology.
- **FR-007**: If copying fails, the system MUST NOT show the success label and MUST keep the address visible.
- **FR-008**: "Ask AI about my experience" MUST show the chat, start a new conversation with no prior history, and send the career-overview question once under the selected lens.
- **FR-009**: Moving between views MUST NOT lose the current conversation, unsent draft or recent chats.
- **FR-010**: The view MUST follow the monochrome light and dark themes, work by keyboard and fit 375px-wide screens.

### Key Entities

- **Portfolio profile**: Name, bio, contact email, GitHub link, and lists of experience roles, skill groups and certifications. Any list may be empty until verified.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A visitor reaches the profile from the chat with one selection (two on mobile, counting the drawer).
- **SC-002**: A visitor has the email address copied with one selection.
- **SC-003**: Zero placeholder or sample markers appear in the view.
- **SC-004**: A visitor starts a conversation about the experience with one selection.
- **SC-005**: The view has no horizontal scrolling at 375px width.

## Assumptions

- **Content still to come**: experience roles, skills and certifications are not yet verified. Until the owner adds them, the live view shows none of the three, so Jira AC1 is only partly met and GL-66 stays open.
- The bio already published on the current roselle.dev home page and `github.com/roselletabuena` are treated as verified.
- The owner confirms the `hello@roselle.dev` mailbox receives mail before launch.
- The server-side chat relay belongs to GL-69; verification uses a simulated reply stream, and the live career question fails until that relay exists.
- Out of scope: Projects view, the sidebar "New Chat" button and its shortcut, resume file download, and page addresses that open the view directly.
