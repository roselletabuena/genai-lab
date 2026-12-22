import {
  CERTIFICATIONS,
  EXPERIENCE_ROLES,
  PORTFOLIO_PROJECTS,
  SKILL_GROUPS,
} from "./mockPortfolioData";
import type { ConversationThread, UIBlock } from "./types";

export const ENTERPRISE_SEARCH_DIAGRAM_BLOCK: UIBlock = {
  type: "architecture_diagram",
  id: "arch-enterprise-search",
  title: "Enterprise Hybrid Search & RAG Architecture",
  subtitle: "Permission-aware retrieval combining BM25 lexical matching + Bedrock semantic vectors",
  nodes: [
    { id: "n1", label: "Web Client", sublabel: "Next.js + SSE", layer: "client" },
    { id: "n2", label: "API Gateway", sublabel: "Auth + Rate Limit", layer: "edge" },
    { id: "n3", label: "Search Orchestrator", sublabel: "AWS Lambda (Fastify)", layer: "compute" },
    { id: "n4", label: "OpenSearch Hybrid", sublabel: "BM25 + k-NN + ACL", layer: "data" },
    { id: "n5", label: "Amazon Bedrock", sublabel: "Rerank + Synthesis", layer: "ai" },
  ],
  flowSteps: [
    {
      step: 1,
      title: "Query Normalization & Identity Resolution",
      detail:
        "Incoming query is authenticated at API Gateway; caller group claims are extracted to build a mandatory OpenSearch ACL pre-filter.",
    },
    {
      step: 2,
      title: "Parallel Hybrid Retrieval",
      detail:
        "Lambda executes BM25 lexical search (for exact IDs, SKUs, and error codes) alongside dense k-NN vector search generated via Bedrock embeddings.",
    },
    {
      step: 3,
      title: "Reciprocal Rank Fusion & Reranking",
      detail:
        "Top candidates from both branches are merged with RRF and trimmed to a strict token budget before entering model context.",
    },
    {
      step: 4,
      title: "Grounded Streaming Synthesis",
      detail:
        "Amazon Bedrock streams a concise answer with inline source citations back through SSE, while DynamoDB records latency and token usage.",
    },
  ],
  scalabilityNotes: [
    "Ingestion runs asynchronously via S3 events → SQS → Lambda chunking workers, isolating indexing spikes from query latency.",
    "ACL filtering happens inside the OpenSearch query filter clause—never post-generation—preventing cross-tenant data leakage.",
    "Semantic cache in DynamoDB short-circuits repeated high-frequency internal queries.",
  ],
};

export const ENTERPRISE_SEARCH_TRADEOFF_BLOCK: UIBlock = {
  type: "tradeoff_matrix",
  id: "tradeoff-enterprise-search",
  title: "Key Architectural Trade-offs",
  chosenHeader: "Chosen Approach",
  alternativeHeader: "Alternative Considered",
  rows: [
    {
      dimension: "Retrieval Strategy",
      chosen: "Hybrid BM25 + Vector (RRF)",
      alternative: "Pure Dense Vector Search",
      rationale:
        "Pure vectors missed exact ticket IDs, API keys, and error codes. Hybrid retrieval improved exact-match precision while keeping semantic recall.",
    },
    {
      dimension: "Access Control",
      chosen: "Pre-retrieval ACL filter in index",
      alternative: "Post-retrieval filtering in app",
      rationale:
        "Pre-filtering guarantees unauthorized chunks never enter the LLM prompt and keeps top-K result counts consistent.",
    },
    {
      dimension: "Compute Layer",
      chosen: "AWS Lambda + Provisioned Concurrency (hot path)",
      alternative: "Always-on ECS Fargate cluster",
      rationale:
        "Matches bursty enterprise search traffic with lower idle cost; provisioned concurrency absorbs morning peak cold starts.",
    },
    {
      dimension: "Response Format",
      chosen: "Typed JSON blocks + Markdown stream",
      alternative: "Unstructured plain-text completion",
      rationale:
        "Structured citations and UI blocks make verification faster for engineers and reduce UI parsing fragility.",
    },
  ],
};

export const INITIAL_CONVERSATIONS: ConversationThread[] = [
  {
    id: "thread-aws-experience",
    title: "My AWS Experience",
    updatedAt: "Today",
    category: "Cloud & AWS",
    messages: [
      {
        id: "msg-aws-1",
        role: "user",
        content: "Give me an overview of your hands-on AWS production experience.",
        timestamp: "10:14 AM",
        personaContext: "recruiter",
      },
      {
        id: "msg-aws-2",
        role: "assistant",
        content:
          "Dete has **5+ years** building and operating cloud-native systems on AWS, with deep focus on serverless architectures, API modernization, and applied Generative AI on Amazon Bedrock.\n\nMost recently, she led phased migrations from legacy services to **AWS Lambda + API Gateway**, built permission-aware **OpenSearch + Bedrock** retrieval pipelines, and standardized local-to-cloud IaC workflows using **AWS SAM and LocalStack**.",
        timestamp: "10:14 AM",
        personaContext: "recruiter",
        blocks: [
          {
            type: "impact_metrics",
            id: "metrics-aws-exp",
            title: "Cloud Delivery Snapshot (Illustrative Placeholder Metrics)",
            footnote:
              "Placeholder figures marked with * will be replaced with verified repository & resume metrics in Phase 2.",
            metrics: [
              {
                label: "Serverless Endpoints",
                value: "25+*",
                detail: "Production Lambda/API Gateway routes managed via SAM",
                isPlaceholder: true,
              },
              {
                label: "Idle Compute Reduction",
                value: "~40%*",
                detail: "Estimated savings after migrating bursty workloads to Lambda",
                isPlaceholder: true,
              },
              {
                label: "Local Parity",
                value: "100%",
                detail: "Fastify standalone + LocalStack DynamoDB/S3 test loop",
              },
            ],
          },
          {
            type: "skills_certs",
            id: "skills-aws-exp",
            title: "AWS Stack & Certifications",
            groups: [SKILL_GROUPS[0]],
            certifications: CERTIFICATIONS,
          },
        ],
        followUps: [
          "Walk me through the trade-offs in your AWS Lambda migration.",
          "Tell me about Dete's professional experience.",
        ],
      },
    ],
  },
  {
    id: "thread-enterprise-search",
    title: "Enterprise Search Architecture",
    updatedAt: "Today",
    category: "System Design",
    messages: [
      {
        id: "msg-es-1",
        role: "user",
        content: "Explain your enterprise search architecture.",
        timestamp: "Yesterday",
        personaContext: "interviewer",
      },
      {
        id: "msg-es-2",
        role: "assistant",
        content:
          "The enterprise search platform was designed to answer both **exact-match engineering queries** (error codes, runbook IDs, config flags) and **conceptual questions** across internal docs without leaking restricted records.\n\nBelow is the end-to-end retrieval pipeline and the core design trade-offs.",
        timestamp: "Yesterday",
        personaContext: "interviewer",
        blocks: [ENTERPRISE_SEARCH_DIAGRAM_BLOCK, ENTERPRISE_SEARCH_TRADEOFF_BLOCK],
        followUps: [
          "How do you handle hallucinations, latency, and cost in Bedrock apps?",
          "Show me your most interesting AI projects.",
        ],
      },
    ],
  },
  {
    id: "thread-genai-projects",
    title: "GenAI Projects",
    updatedAt: "2d ago",
    category: "Applied AI",
    messages: [
      {
        id: "msg-genai-1",
        role: "user",
        content: "Show me your most interesting AI projects.",
        timestamp: "2d ago",
        personaContext: "developer",
      },
      {
        id: "msg-genai-2",
        role: "assistant",
        content:
          "Here are the AI engineering projects that best reflect how I approach Generative AI in production—combining **Amazon Bedrock**, **typed UI schemas**, **hybrid RAG**, and **MCP developer tooling**.",
        timestamp: "2d ago",
        personaContext: "developer",
        blocks: [
          {
            type: "project_cards",
            id: "projects-genai-thread",
            title: "Selected AI & Cloud Engineering Projects",
            projects: PORTFOLIO_PROJECTS,
          },
        ],
        followUps: [
          "Show me how you structure streaming AI responses with typed UI blocks.",
          "How do you build MCP automation tools for engineering workflows?",
        ],
      },
    ],
  },
  {
    id: "thread-system-design",
    title: "System Design Discussions",
    updatedAt: "3d ago",
    category: "Architecture",
    messages: [
      {
        id: "msg-sd-1",
        role: "user",
        content: "Walk me through the trade-offs in your AWS Lambda migration.",
        timestamp: "3d ago",
        personaContext: "interviewer",
      },
      {
        id: "msg-sd-2",
        role: "assistant",
        content:
          "Migrating a legacy Node.js API to AWS Lambda works best when treated as an incremental **Strangler-Fig** transition rather than a big-bang rewrite. By wrapping a Fastify 5 application with `@fastify/aws-lambda`, the team preserved local dev ergonomics while shifting traffic route-by-route.",
        timestamp: "3d ago",
        personaContext: "interviewer",
        blocks: [
          {
            type: "tradeoff_matrix",
            id: "tradeoff-lambda-thread",
            title: "AWS Lambda Migration Trade-off Matrix",
            chosenHeader: "Fastify + Lambda Adapter",
            alternativeHeader: "Rewrite as Raw Lambda Handlers",
            rows: [
              {
                dimension: "Local Dev Speed",
                chosen: "Instant local Fastify server on :3001",
                alternative: "SAM local Docker spin-up per request",
                rationale:
                  "Preserved sub-second hot reload while keeping production deployment 100% serverless.",
              },
              {
                dimension: "Cold Start Profile",
                chosen: "Slightly larger bundle, mitigated via tree-shaking",
                alternative: "Minimal single-route bundle",
                rationale:
                  "Kept cold starts well within interactive API budgets without duplicating middleware across 25+ handlers.",
              },
              {
                dimension: "Rollback Safety",
                chosen: "API Gateway weighted stage routing",
                alternative: "DNS cutover",
                rationale:
                  "Enabled instant per-endpoint fallback to legacy compute if p99 latency or error rate spiked.",
              },
            ],
          },
        ],
        followUps: [
          "Explain your enterprise search architecture.",
          "How do you handle hallucinations, latency, and cost in Bedrock apps?",
        ],
      },
    ],
  },
  {
    id: "thread-mcp-automation",
    title: "MCP Automation",
    updatedAt: "5d ago",
    category: "Tooling",
    messages: [
      {
        id: "msg-mcp-1",
        role: "user",
        content: "How do you build MCP automation tools for engineering workflows?",
        timestamp: "5d ago",
        personaContext: "developer",
      },
      {
        id: "msg-mcp-2",
        role: "assistant",
        content:
          "I treat **Model Context Protocol (MCP)** servers like internal APIs with strict schemas and explicit read/write separation. Every tool validates inputs with Zod, returns compact structured JSON (not raw multi-kilobyte dumps), and isolates side-effecting operations behind confirmation checks.",
        timestamp: "5d ago",
        personaContext: "developer",
        blocks: [
          {
            type: "code_snippet",
            id: "code-mcp-tool",
            title: "Typed MCP Tool Registration with Guardrails",
            language: "typescript",
            filename: "mcp-tools/searchArchitecture.ts",
            caption:
              "Illustrative pattern showing strict Zod schema validation and compact structured output for agent consumption.",
            code: `import { z } from "zod";

export const queryDependencyGraphTool = {
  name: "query_dependency_graph",
  description: "Trace inbound callers and downstream dependencies for a module.",
  inputSchema: z.object({
    targetPath: z.string().min(1),
    maxDepth: z.number().int().min(1).max(3).default(2),
  }),
  async execute(input: { targetPath: string; maxDepth: number }) {
    const graph = await loadAstGraph();
    const trace = graph.trace(input.targetPath, { depth: input.maxDepth });
    return {
      module: input.targetPath,
      callers: trace.inbound.slice(0, 12),
      dependencies: trace.outbound.slice(0, 12),
    };
  },
};`,
          },
        ],
        followUps: [
          "Show me your most interesting AI projects.",
          "Show me how you structure streaming AI responses with typed UI blocks.",
        ],
      },
    ],
  },
  {
    id: "thread-technical-skills",
    title: "Technical Skills",
    updatedAt: "1w ago",
    category: "Profile",
    messages: [
      {
        id: "msg-skills-1",
        role: "user",
        content: "What are Dete's core technical skills and certifications?",
        timestamp: "1w ago",
        personaContext: "recruiter",
      },
      {
        id: "msg-skills-2",
        role: "assistant",
        content:
          "Dete's core strengths sit at the intersection of **AWS Serverless Cloud**, **Applied Generative AI**, and **Strict TypeScript Full-Stack Engineering**.",
        timestamp: "1w ago",
        personaContext: "recruiter",
        blocks: [
          {
            type: "skills_certs",
            id: "skills-full-thread",
            title: "Technical Capabilities & Certifications",
            groups: SKILL_GROUPS,
            certifications: CERTIFICATIONS,
          },
          {
            type: "experience_timeline",
            id: "timeline-preview-thread",
            title: "Career Progression",
            roles: EXPERIENCE_ROLES,
          },
        ],
        followUps: [
          "Tell me about Dete's professional experience.",
          "Show me your most interesting AI projects.",
        ],
      },
    ],
  },
];
