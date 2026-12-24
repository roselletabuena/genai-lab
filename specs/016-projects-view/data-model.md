# Data Model

`ProjectCategory = "GenAI" | "Search" | "Cloud & AWS" | "Automation"`
`PortfolioProject { id: string; name: string; category: ProjectCategory; stack: string[]; githubUrl?: string }`
`PROJECT_CATEGORIES`: the four literals. `PORTFOLIO_PROJECTS`: the four sample projects, no `githubUrl`.
`WorkspaceView = "chat" | "profile" | "projects"`.
