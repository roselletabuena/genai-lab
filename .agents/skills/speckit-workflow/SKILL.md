---
name: speckit-workflow
description: >-
  Automates the end-to-end Spec-Kit and Jira story workflow: ingests a Jira ticket,
  creates an isolated git worktree, runs /speckit-specify, runs /speckit-clarify
  (always auto-accepting recommendations), enforces a hard Spec Readiness Gate
  (requiring spec.md Status: Ready and 100% passing checklist before planning),
  runs /speckit-plan, /speckit-tasks, /speckit-analyze (with automatic CRITICAL/HIGH
  remediation), and /speckit-implement, then verifies quality gates, commits atomically,
  opens a PR, and updates Jira. Use whenever asked to run the automated speckit workflow
  or implement a Jira ticket through the full Spec-Kit pipeline.
compatibility: Requires git, PowerShell, TWG CLI (twg), GitHub CLI (gh), and .specify/ structure
---

# Automated Spec-Kit Jira Workflow (`/speckit-workflow`)

## User Input

```text
$ARGUMENTS
```

You **MUST** parse `$ARGUMENTS` for a Jira issue key (e.g., `GL-63`) or Jira browse URL (e.g., `https://the-three-devsketeers.atlassian.net/browse/GL-63`) plus any optional user instructions. If no Jira ticket key or URL is supplied, ask the user for the Jira ticket before proceeding.

> **Skill Routing Note**: Prefer `speckit-workflow` over `jira-story-implementer` whenever the user asks for `/speckit-workflow`, mentions Spec-Kit artifacts (`spec.md`, `plan.md`, `tasks.md`), or wants full Spec-Driven Development governance before coding. Use `jira-story-implementer` only for direct code-first Jira tasks that explicitly skip Spec-Kit authoring.

---

## Pipeline Architecture & Where `/speckit-analyze` Fits

`/speckit-analyze` runs **immediately after `/speckit-tasks` and right before `/speckit-implement`**. At that boundary all three design artifacts (`spec.md`, `plan.md`, and `tasks.md`) exist and can be cross-checked against each other and `.specify/memory/constitution.md` before any production code is written.

```mermaid
flowchart TD
    J["1. Ingest Jira Ticket & Transition -> In Progress"] --> W["2. Create Isolated Worktree off origin/main"]
    W --> S["3. /speckit-specify\nDraft spec.md (Status: Draft) + checklists/requirements.md"]
    S --> C["4. /speckit-clarify (Auto-Recommendation Mode)\nAlways select Recommended/Suggested answers"]
    C --> G{"5. HARD GATE: Spec Readiness\ncheck-spec-readiness.ps1 -Promote"}
    G -->|"Fails (Status != Ready)"| HALT1["STOP: Report blocking checklist/spec gaps\nDo NOT run /speckit-plan"]
    G -->|"Passes (Status == Ready)"| P["6. Graph Query/Sync + /speckit-plan\nGenerate plan.md, research.md, data-model.md, contracts/, quickstart.md"]
    P --> T["7. /speckit-tasks\nGenerate TDD-ordered tasks.md"]
    T --> A["8. /speckit-analyze\nCross-check spec.md + plan.md + tasks.md + constitution.md"]
    A --> AR{"CRITICAL or HIGH issues?"}
    AR -->|"Yes (<= 2 passes)"| FIX["Auto-remediate artifacts & re-run /speckit-analyze"]
    FIX --> A
    AR -->|"CRITICAL remains after 2 passes"| HALT2["STOP: Report unresolved CRITICAL issues"]
    AR -->|"0 CRITICAL"| I["9. /speckit-implement + npm run verify + graph:generate"]
    I --> PR["10. Atomic Commits -> Rebase & Open PR -> Link & Transition Jira"]
```

---

## Execution Protocol

Track progress visibly across these phases using `update_steps`. Load each referenced skill's `SKILL.md` immediately before executing its phase so every Spec-Kit hook (`.specify/extensions.yml`) and template rule is honored verbatim.

### Phase 1: Ingest Jira Ticket & Transition to `In Progress`

1. Read `twg` / `twg-jira` conventions if unfamiliar. Fetch the full Jira workitem (include `--site <domain>` if `$ARGUMENTS` contains a site URL):
   ```powershell
   $env:TWG_AGENT_DEFAULTS = "1"
   twg jira workitem get <JIRA-KEY> --full -o json
   ```
2. Extract and summarize:
   - **Jira Key, URL & Summary** (e.g., `GL-63`)
   - **Current Jira Status**
   - **Parent Epic** (`parent.key` and title)
   - **User Story, Description & Acceptance Criteria** (all Given/When/Then scenarios, constraints, and non-goals)
   - **Subtasks & Issue Links** (`is blocked by`, `blocks`, `relates to` — note any open `is blocked by` links in `spec.md` Dependencies/Assumptions)
3. **Transition Jira Status (`To Do` → `In Progress`)**:
   - Discover available transitions (read-only):
     ```powershell
     $env:TWG_AGENT_DEFAULTS = "1"
     twg jira workitem transition --id <JIRA-KEY> -o json
     ```
   - If the ticket is not yet `In Progress` (or `Done`) and an `In Progress` transition exists with no missing user-decision required screen fields, transition it:
     ```powershell
     $env:TWG_AGENT_DEFAULTS = "1"
     twg jira workitem transition --id <JIRA-KEY> --transition-id <IN_PROGRESS_ID> -o json
     ```

---

### Phase 2: Isolated Git Worktree Setup (Constitution §II)

Never implement on `main` or contaminate the root checkout:

1. Derive a compliant branch name:
   - Format: `<type>/<JIRA-KEY>-<kebab-case-slug>` (`feat`, `fix`, `refactor`, `test`, `chore`, `docs`; uppercase Jira key; lowercase slug <= 40 chars).
   - Example: `feat/GL-63-persist-recent-chats`.
2. Fetch `origin/main` and create an isolated worktree under `.worktrees/` (git-ignored; `.worktrees/<JIRA-KEY>-<slug>` or `.worktrees/<type>/<JIRA-KEY>-<slug>`):
   ```powershell
   git fetch origin main
   git worktree add -b <type>/<JIRA-KEY>-<slug> .worktrees/<JIRA-KEY>-<slug> origin/main
   ```
   _(If the branch or worktree already exists from an earlier partial run, reuse it cleanly after verifying `git status`.)_
3. **Pin Spec-Kit execution to the worktree**:
   - Run all subsequent PowerShell, `npm`, `git`, and `.specify/scripts/powershell/*.ps1` commands with `<WORKTREE_ROOT>` as the working directory (or `$env:SPECIFY_INIT_DIR = "<WORKTREE_ROOT>"`).
   - If `.agents/skills/speckit-workflow/scripts/check-spec-readiness.ps1` does not yet exist in `<WORKTREE_ROOT>` (for example, before `speckit-workflow` is merged into `origin/main`), invoke it via its `<REPO_ROOT>` path with `$env:SPECIFY_INIT_DIR = "<WORKTREE_ROOT>"` so path resolution still targets the worktree without dirtying it.
   - If an untracked `specs/<NNN>-<slug>/` folder for `<JIRA-KEY>` already exists in the root workspace before worktree creation, move or copy it into `<WORKTREE_ROOT>/specs/` and set `<WORKTREE_ROOT>/.specify/feature.json` to point to it so no prior work is lost or left dirty in root.
   - Ensure workspace dependencies are available in `<WORKTREE_ROOT>` before running build/test commands (e.g., `npm ci` when `node_modules` is absent).

---

### Phase 3: `/speckit-specify` — Author Specification from Jira Ticket

Read and execute [`.agents/skills/speckit-specify/SKILL.md`](../speckit-specify/SKILL.md) inside `<WORKTREE_ROOT>` using the full Jira issue context as the input description:

1. Execute `.specify/extensions.yml` `before_specify` hooks (if present) and resolve the spec template via:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .specify/scripts/powershell/resolve-template.ps1 spec-template -Json
   ```
2. Create `specs/<NNN>-<short-name>/spec.md` and persist `{ "feature_directory": "specs/<NNN>-<short-name>" }` to `<WORKTREE_ROOT>/.specify/feature.json`. When choosing sequential `<NNN>`, scan both `<WORKTREE_ROOT>/specs/` and `<REPO_ROOT>/specs/` (plus `git ls-tree -d --name-only origin/main specs` / remote branches if present) and pick `max(NNN) + 1` to avoid numbering collisions across concurrent worktrees.
3. Keep `**Status**: Draft` during initial authoring and include a `**Jira Reference**:` metadata line linking `<JIRA-KEY>`, parent epic, and linked issues.
4. Translate every Jira user outcome and Given/When/Then criterion into complete User Stories, testable Functional Requirements (`FR-001`...), measurable technology-agnostic Success Criteria (`SC-001`...), Edge Cases, and Key Entities.
5. Generate and evaluate `SPECIFY_FEATURE_DIRECTORY/checklists/requirements.md` and run `after_specify` hooks.
6. **Automated Pipeline Rule (Overrides `speckit-specify` Step 8c.3–8c.9 interactive wait)**:
   - If the Jira ticket lacks any coherent user goal or requirements altogether (e.g., empty placeholder ticket where user scenarios cannot be determined), do **not** invent fictional product requirements — leave `**Status**: Draft`, record the failing items in `checklists/requirements.md`, run `after_specify` hooks, skip Phase 4, and let Phase 5 abort cleanly.
   - Otherwise, if up to 3 `[NEEDS CLARIFICATION]` markers remain after drafting, **skip `speckit-specify` Step 8c.3–8c.9 interactive prompts** (do **not** pause for user input in Phase 3), still execute `after_specify` hooks, and pass the remaining markers directly into Phase 4 (`/speckit-clarify`).

---

### Phase 4: `/speckit-clarify` — Automated Clarification (Always Choose Recommendation)

Read and execute [`.agents/skills/speckit-clarify/SKILL.md`](../speckit-clarify/SKILL.md) inside `<WORKTREE_ROOT>` with the following **autonomous recommendation policy**:

1. Run any `before_clarify` hooks from `.specify/extensions.yml`, execute `.specify/scripts/powershell/check-prerequisites.ps1 -Json -PathsOnly`, and load `.specify/memory/constitution.md` plus `FEATURE_SPEC`.
2. Perform the full 10-category ambiguity & coverage scan (plus any `[NEEDS CLARIFICATION]` markers from Phase 3) and build the prioritized queue of up to 5 high-impact clarification questions.
3. **Always Select the Recommendation (`do always the recommendation`)**:
   - Do **NOT** stop to ask the user to answer clarification questions interactively.
   - Process one question at a time (up to 5 max):
     1. Formulate the well-formed `**Question:** ...?`, `"Why it matters"` sentence, option table (or short-answer prompt), and determine `**Recommended:** Option [X] - <reasoning>` (or `**Suggested:** <answer> - <reasoning>`) grounded in `.specify/memory/constitution.md`, Jira ticket context, and codebase conventions.
     2. **Automatically accept the `Recommended` / `Suggested` answer**.
     3. Immediately integrate the answer into `spec.md`:
        - Add `- Q: <question> → A: <recommended answer>` under `## Clarifications` → `### Session YYYY-MM-DD`.
        - Update the affected Functional Requirements, User Scenarios, Data Entities, Edge Cases, or Success Criteria sections and remove any resolved `[NEEDS CLARIFICATION]` marker or contradictory text.
     4. Output a compact summary of each question and its auto-accepted recommendation in your progress report.
4. Re-validate and update `FEATURE_DIR/checklists/requirements.md` per `/speckit-clarify` Step 9, and run any `after_clarify` hooks.

---

### Phase 5: HARD GATE — Spec Readiness Verification (`Status: Ready`)

**NON-NEGOTIABLE RULE**: Never proceed to `/speckit-plan` unless `spec.md` passes every quality check and its status is `**Status**: Ready`.

1. Execute the readiness gate script from `<WORKTREE_ROOT>` (falling back to `<REPO_ROOT>/.agents/skills/speckit-workflow/scripts/check-spec-readiness.ps1` with `$env:SPECIFY_INIT_DIR = "<WORKTREE_ROOT>"` if the skill is not yet committed on `origin/main`):
   ```powershell
   $scriptPath = if (Test-Path .agents/skills/speckit-workflow/scripts/check-spec-readiness.ps1) {
       ".agents/skills/speckit-workflow/scripts/check-spec-readiness.ps1"
   } else {
       "<REPO_ROOT>/.agents/skills/speckit-workflow/scripts/check-spec-readiness.ps1"
   }
   powershell -NoProfile -ExecutionPolicy Bypass -File $scriptPath -Promote -Json
   ```
2. Parse the JSON result and exit code:
   - The script verifies:
     - `spec.md` exists and is non-empty
     - `0` `[NEEDS CLARIFICATION]` markers remain (ignoring inline backticked references)
     - `0` unreplaced template placeholders remain
     - Mandatory sections (`User Scenarios & Testing`, `Requirements`, `Success Criteria`) exist
     - `checklists/requirements.md` exists (with >0 items) and **all** `checklists/*.md` files have **0 unchecked (`- [ ]`) items**
   - When `-Promote` is set and all checks pass, the script automatically updates the unfenced `**Status**: Draft` header → `**Status**: Ready` in `spec.md` and exits `0`.
3. **Gate Enforcement**:
   - **If exit code != 0 or `ready == false` or `status != "Ready"`**:
     - If the failure is fixable from existing Jira context (e.g., an implementation detail leaked into `spec.md` failing a checklist item), perform at most 1 spec cleanup pass, re-evaluate `checklists/requirements.md`, and re-run `check-spec-readiness.ps1 -Promote -Json`.
     - If still `ready == false`: **ABORT THE WORKFLOW IMMEDIATELY**. Do **NOT** invoke `/speckit-plan`. Output the `blockingReasons` and unchecked checklist items clearly so the user can refine the Jira ticket or spec.
   - **Only when `ready == true` and `status == "Ready"`**: proceed to Phase 6.

---

### Phase 6: Pre-Plan Knowledge Graph Check & `/speckit-plan`

1. Re-verify `spec.md` status is `Ready` (`check-spec-readiness.ps1 -Json` exits `0`).
2. **Consult AST Knowledge Graph (`AGENTS.md` §4.2 & `graphify-auto-sync`)**:
   - Query `.agents/knowledge-graph/` (`npm run graph:query "<module-or-route>"`) to trace existing callers, routes, schemas, and UI components touched by the feature before designing `plan.md`.
3. Read and execute [`.agents/skills/speckit-plan/SKILL.md`](../speckit-plan/SKILL.md) inside `<WORKTREE_ROOT>`:
   - Run `before_plan` hooks if configured, then `.specify/scripts/powershell/setup-plan.ps1 -Json`.
   - Validate all Constitution Check gates against `.specify/memory/constitution.md` (TDD at public seams, isolated worktrees, Zod/Pydantic boundary validation, atomic commits, LocalStack/SAM parity).
   - Generate `research.md` (Phase 0) and `data-model.md`, `contracts/` (if external/API/UI boundaries exist), `quickstart.md`, and completed `plan.md` (Phase 1).
   - Execute `after_plan` hooks if configured.

---

### Phase 7: `/speckit-tasks` — Generate Dependency & TDD-Ordered Tasks

Read and execute [`.agents/skills/speckit-tasks/SKILL.md`](../speckit-tasks/SKILL.md) inside `<WORKTREE_ROOT>`:

1. Run `before_tasks` hooks if configured, then `.specify/scripts/powershell/setup-tasks.ps1 -Json`.
2. Generate `FEATURE_DIR/tasks.md` strictly following the `- [ ] T### [P?] [US#?] Description with exact file path` checklist format.
3. **Constitution §I Alignment**: Because `.specify/memory/constitution.md` mandates **Test-Driven Development (TDD) at Public Seams (NON-NEGOTIABLE)** (_"Every acceptance criterion MUST have at least one test case traced to it. Tests are written against public interfaces (seams) before implementation begins"_), always include failing-test tasks ahead of implementation tasks in each User Story phase (`[US1]`, `[US2]`, ...).
4. Execute `after_tasks` hooks if configured.

---

### Phase 8: `/speckit-analyze` — Cross-Artifact Audit & Auto-Remediation

Read and execute [`.agents/skills/speckit-analyze/SKILL.md`](../speckit-analyze/SKILL.md) inside `<WORKTREE_ROOT>`:

1. Run `before_analyze` hooks if configured, then `.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireSpec -RequireTasks -IncludeTasks`.
2. Perform the read-only cross-artifact consistency analysis across `spec.md`, `plan.md`, `tasks.md`, and `.specify/memory/constitution.md` (`Duplication`, `Ambiguity`, `Underspecification`, `Constitution Alignment`, `Coverage Gaps`, `Inconsistency`), output the compact `Specification Analysis Report`, and run `after_analyze` hooks if configured.
3. **Automated Remediation Policy (Max 2 Passes)**:
   - **Case A (`0 CRITICAL` and `0 HIGH` findings)**: Proceed directly to Phase 9 (`/speckit-implement`).
   - **Case B (`CRITICAL > 0` or `HIGH > 0`, and `pass <= 2`)**:
     1. Apply minimal, targeted fixes to `tasks.md`, `plan.md`, and/or `spec.md` to resolve every `CRITICAL` and `HIGH` finding (never weaken `.specify/memory/constitution.md`).
     2. If `spec.md` was modified, re-run `check-spec-readiness.ps1 -Json` to ensure `**Status**: Ready` and checklist compliance remain intact.
     3. Re-run `/speckit-analyze` to verify resolution.
   - **Case C (After 2 remediation passes)**:
     - If **`CRITICAL > 0`** still remain: **STOP BEFORE `/speckit-implement`** and report the unresolved `CRITICAL` findings to the user.
     - If **`CRITICAL == 0`**: note any residual non-critical items and proceed to Phase 9.

---

### Phase 9: `/speckit-implement` & Repository Verification Gates

1. Read and execute [`.agents/skills/speckit-implement/SKILL.md`](../speckit-implement/SKILL.md) inside `<WORKTREE_ROOT>`:
   - Run `before_implement` hooks if configured, then `.specify/scripts/powershell/check-prerequisites.ps1 -Json -RequireTasks -IncludeTasks`.
   - Check all files in `FEATURE_DIR/checklists/` (Phase 5 already requires 0 unchecked items across `checklists/*.md`; if any new unchecked item was added later, follow `/speckit-implement` Step 2 and ask before bypassing).
   - Execute tasks phase-by-phase following Red-Green-Refactor TDD ([`tdd`](../tdd/SKILL.md)), marking each completed task `[X]` in `tasks.md`, then execute `after_implement` hooks if configured.
2. **Knowledge Graph Refresh (`AGENTS.md` §4.3 & [`graphify-auto-sync`](../graphify-auto-sync/SKILL.md))**:
   - At story completion boundary (or when routes, services, schemas, or components changed), regenerate the AST graph:
     ```powershell
     npm run graph:generate
     ```
3. **Mandatory Quality Verification Gate (`AGENTS.md` §2 & §3.1)**:
   - Run formatting, linting, strict TypeScript typechecking, graph verification, and tests inside `<WORKTREE_ROOT>`:
     ```powershell
     npm run verify
     npm test
     ```
   - _(If `sandbox-runner/` Go files or Python services were modified, run their respective test suites as well.)_
   - Fix all errors until every verification command exits `0` (`npm run format` if Prettier check fails).

---

### Phase 10: Atomic Commits, Pull Request & Jira Synchronization

1. **Atomic Conventional Commits ([`git-atomic-commit`](../git-atomic-commit/SKILL.md) & Constitution §IV)**:
   - Verify no `.env*`, secrets, or ephemeral `.specify/pr-body.md` files are staged.
   - Group changes into bisectable, single-purpose Conventional Commits using explicit file paths:
     ```text
     <type>(<scope>): [<JIRA-KEY>] <imperative description>
     ```
     _(e.g., separate spec/design artifacts commit, test/implementation slices, as appropriate so each commit builds cleanly)._
2. **Rebase & Open Pull Request ([`pr-creator`](../pr-creator/SKILL.md))**:
   - Fetch and rebase onto latest `origin/main`, re-verifying `npm run typecheck` and `npm test` if rebased:
     ```powershell
     git fetch origin main
     git rebase origin/main
     git push -u origin HEAD --force-with-lease
     ```
   - Render `.specify/pr-body.md` (linking `<JIRA-KEY>`, Parent Epic, executive summary, key changes, verification test output, and `genai-lab` Constitution §I–§V compliance checklist) and create the PR:
     ```powershell
     gh pr create --base main --head "<branch-name>" --title "<type>(<scope>): [<JIRA-KEY>] <imperative summary>" --body-file ".specify/pr-body.md"
     ```
3. **Synchronize Jira (`twg-jira`)**:
   - Attach the PR remote link and post an implementation summary comment to `<JIRA-KEY>` (use a single-quoted PowerShell here-string `@'...'@` with `'@` at column 0, or single-quoted lines joined with ``"`n"``, so Markdown backticks are never misinterpreted as PowerShell escape sequences like `` `t `` or `` `n ``):
     ```powershell
     $env:TWG_AGENT_DEFAULTS = "1"
     $prUrl = "<PR_URL>"
     $prTitle = "<PR_TITLE>"
     twg jira workitem link pr --id <JIRA-KEY> --target $prUrl --title $prTitle -o json
     $commentLines = @(
         "Implemented in Pull Request: $prUrl",
         '',
         '- Spec validated (`Status: Ready`) and analyzed across `spec.md`, `plan.md`, and `tasks.md`.',
         '- All verification gates (`npm run verify`, `npm test`) passing.'
     )
     $commentBody = $commentLines -join "`n"
     twg jira workitem comment create --issue-id <JIRA-KEY> --body $commentBody --body-format markdown -o json
     ```
   - Discover available workflow transitions (`twg jira workitem transition --id <JIRA-KEY> -o json`):
     - If an `In Review` transition exists (with no missing user-decision required screen fields), transition to `In Review`; otherwise leave `In Progress` (or transition per user instruction, asking first if Jira requires a user-decision field such as `Resolution`).
4. **Completion Report**:
   - Report the Jira ticket URL, `SPEC_FILE` (`Status: Ready`), analysis metrics, verification results, PR URL, and worktree status (`git worktree remove <WORKTREE_ROOT>` once pushed and clean, or report its path if kept for review).
