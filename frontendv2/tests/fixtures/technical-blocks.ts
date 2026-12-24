export const projectCardsBlock = {
  type: "project_cards",
  id: "project_cards-1",
  title: "Selected Projects",
  projects: [
    {
      id: "p1",
      name: "Enterprise Search",
      tagline: "Hybrid retrieval at scale",
      description: "Semantic and keyword search over internal documents.",
      category: "Search",
      stack: ["OpenSearch", "Lambda"],
      status: "Production",
      githubUrl: "https://github.com/example/enterprise-search",
      architectureSummary: "Serverless ingestion with hybrid ranking.",
    },
    {
      id: "p2",
      name: "Agent Lab",
      tagline: "Tool-calling agents",
      description: "Experiments with orchestration.",
      category: "GenAI",
      stack: ["Python"],
      status: "Exploring",
      githubUrl: "javascript:alert(1)",
    },
  ],
};

export const architectureBlock = {
  type: "architecture_diagram",
  id: "architecture_diagram-1",
  title: "Enterprise Search Architecture",
  subtitle: "Serverless retrieval pipeline",
  nodes: [
    { id: "n1", label: "Web App", sublabel: "Next.js", layer: "client" },
    { id: "n2", label: "API Gateway", sublabel: "REST", layer: "edge" },
    { id: "n3", label: "Lambda", sublabel: "Query service", layer: "compute" },
    { id: "n4", label: "Bedrock", sublabel: "Embeddings", layer: "ai" },
    { id: "n5", label: "OpenSearch", sublabel: "Index", layer: "data" },
  ],
  flowSteps: [
    { step: 1, title: "Query received", detail: "Gateway forwards the request." },
    { step: 2, title: "Embed and search", detail: "Hybrid retrieval over the index." },
  ],
  scalabilityNotes: ["Lambda scales per request"],
};

export const tradeoffBlock = {
  type: "tradeoff_matrix",
  id: "tradeoff_matrix-1",
  title: "Serverless vs Containers",
  chosenHeader: "Lambda",
  alternativeHeader: "ECS Fargate",
  rows: [
    {
      dimension: "Ops overhead",
      chosen: "Minimal",
      alternative: "Cluster upkeep",
      rationale: "Small team, spiky traffic.",
    },
  ],
};

export const codeBlock = {
  type: "code_snippet",
  id: "code_snippet-1",
  title: "Retry helper",
  language: "typescript",
  filename: "retry.ts",
  code: 'export async function retry<T>(fn: () => Promise<T>) {\n  return fn(); // <b>"x"</b>\n}',
  caption: "Exponential backoff omitted for brevity.",
};
