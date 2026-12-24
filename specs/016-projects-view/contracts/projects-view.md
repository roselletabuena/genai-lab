# Contract: ProjectsView

`ProjectsView({ projects: PortfolioProject[]; onWalkThrough: (project: PortfolioProject) => void })`

- Test ids: `projects-view`, `project-filter-<category>`, `project-filter-all`, `project-card-<id>`, `project-walkthrough-<id>`.
- `aria-pressed` marks the selected pill.
- Walk-through prompt: `Walk me through the architecture of ${project.name}`.
