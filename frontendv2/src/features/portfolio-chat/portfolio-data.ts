import type { ExperienceTimelineData, SkillsCertsData } from "./adaptive-blocks";

export interface PortfolioProfile {
  name: string;
  bio: string;
  email: string;
  githubUrl: string;
  roles: ExperienceTimelineData["roles"];
  skillGroups: SkillsCertsData["groups"];
  certifications: SkillsCertsData["certifications"];
}

/**
 * Verified facts only. Add real roles, skill groups and certifications to the empty lists; each
 * section appears on Profile & Resume once its list has an entry. Never add sample values.
 */
export const PORTFOLIO_PROFILE: PortfolioProfile = {
  name: "Roselle Tabuena",
  bio: "A full-stack software engineer who can't stop tinkering with Generative AI. I turn “wouldn't it be cool if an AI could…” into things that actually ship, and I write down what breaks along the way.",
  email: "hello@roselle.dev",
  githubUrl: "https://github.com/roselletabuena",
  roles: [],
  skillGroups: [],
  certifications: [],
};

export const PROJECT_CATEGORIES = ["GenAI", "Search", "Cloud & AWS", "Automation"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export interface PortfolioProject {
  id: string;
  name: string;
  category: ProjectCategory;
  stack: string[];
  githubUrl?: string;
}

/**
 * TODO(GL-72): sample projects copied from the API's portfolio_data.json by owner decision
 * (2026-12-24). This is the one exception to the "verified facts only" rule above. Replace them
 * with verified projects, and add `githubUrl` where one exists, before the site goes live.
 */
export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: "proj-conversational-portfolio",
    name: "api.roselle.dev — Adaptive AI Portfolio",
    category: "GenAI",
    stack: ["Next.js 16", "React 19", "TypeScript", "Amazon Bedrock", "Fastify", "Tailwind v4"],
  },
  {
    id: "proj-enterprise-search",
    name: "Enterprise Hybrid Search & RAG Platform",
    category: "Search",
    stack: ["Amazon Bedrock", "OpenSearch", "AWS Lambda", "Step Functions", "DynamoDB"],
  },
  {
    id: "proj-mcp-automation",
    name: "MCP Engineering Automation Suite",
    category: "Automation",
    stack: ["TypeScript", "MCP SDK", "Node.js", "Graphify AST", "GitHub CLI"],
  },
  {
    id: "proj-lambda-migration",
    name: "Zero-Downtime AWS Lambda Migration Kit",
    category: "Cloud & AWS",
    stack: ["AWS Lambda", "API Gateway", "AWS SAM", "Fastify 5", "LocalStack"],
  },
];

export type ProjectFilter = "All" | ProjectCategory;

export function filterProjects(projects: PortfolioProject[], filter: ProjectFilter) {
  return filter === "All" ? projects : projects.filter((p) => p.category === filter);
}
