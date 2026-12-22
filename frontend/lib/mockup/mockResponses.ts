import {
  ENTERPRISE_SEARCH_DIAGRAM_BLOCK,
  ENTERPRISE_SEARCH_TRADEOFF_BLOCK,
} from "./mockConversations";
import {
  CERTIFICATIONS,
  EXPERIENCE_ROLES,
  PORTFOLIO_PROJECTS,
  SKILL_GROUPS,
} from "./mockPortfolioData";
import type { PersonaId, UIBlock } from "./types";

export interface MockedAIResponse {
  content: string;
  blocks: UIBlock[];
  followUps: string[];
}

const STREAMING_UI_CODE_BLOCK: UIBlock = {
  type: "code_snippet",
  id: "code-adaptive-registry",
  title: "Schema-Driven Adaptive UI Registry Pattern",
  language: "typescript",
  filename: "lib/adaptive/blockRegistry.ts",
  caption:
    "The LLM emits a typed discriminated union payload; React maps each block safely without ever evaluating raw HTML.",
  code: `type UIBlock =
  | { type: "experience_timeline"; roles: TimelineRole[] }
  | { type: "architecture_diagram"; nodes: ArchNode[]; flowSteps: FlowStep[] }
  | { type: "tradeoff_matrix"; rows: TradeoffRow[] }
  | { type: "project_cards"; projects: ProjectCardItem[] };

export function renderAdaptiveBlock(block: UIBlock) {
  switch (block.type) {
    case "experience_timeline":
      return <ExperienceTimelineBlock data={block} />;
    case "architecture_diagram":
      return <ArchitectureDiagramBlock data={block} />;
    case "tradeoff_matrix":
      return <TradeoffMatrixBlock data={block} />;
    case "project_cards":
      return <ProjectCardsBlock data={block} />;
  }
}`,
};

const AI_PROJECTS_PREVIEW_DIAGRAM: UIBlock = {
  type: "architecture_diagram",
  id: "arch-ai-portfolio-preview",
  title: "Adaptive AI Portfolio Runtime (Target Phase 2 Architecture)",
  subtitle: "How structured UI blocks will stream from Amazon Bedrock in production",
  nodes: [
    { id: "p1", label: "Next.js 16 UI", sublabel: "Persona + Block Registry", layer: "client" },
    { id: "p2", label: "Fastify 5 API", sublabel: "AWS Lambda SSE", layer: "compute" },
    { id: "p3", label: "Amazon Bedrock", sublabel: "Converse + Tool Use", layer: "ai" },
    { id: "p4", label: "DynamoDB", sublabel: "Usage Cap + Cache", layer: "data" },
  ],
  flowSteps: [
    {
      step: 1,
      title: "Persona-Scoped System Context",
      detail:
        "Client sends visitor persona (Recruiter / Developer / Interviewer) and conversation turn.",
    },
    {
      step: 2,
      title: "Bedrock Tool Selection",
      detail:
        "Model streams concise prose while invoking structured UI tools (timeline, diagram, matrix).",
    },
    {
      step: 3,
      title: "Schema Validation & Hydration",
      detail:
        "Frontend validates incoming JSON blocks and mounts matching React components cleanly.",
    },
  ],
};

export function resolveMockResponse(prompt: string, persona: PersonaId): MockedAIResponse {
  const q = prompt.toLowerCase();

  // ==========================================================================
  // Core Flow 1 (Recruiter): Professional Experience
  // ==========================================================================
  if (
    q.includes("professional experience") ||
    q.includes("career") ||
    q.includes("background") ||
    q.includes("resume") ||
    q.includes("work history")
  ) {
    const introByPersona: Record<PersonaId, string> = {
      recruiter:
        "Dete (Roselle) is a **Senior Software Engineer** specializing in **AWS cloud architectures, enterprise search, and applied Generative AI**. Over the past 5+ years, she has led serverless migrations, shipped Bedrock-powered search assistants, and built developer automation tools that balance delivery speed with operational reliability.\n\nClick any role in the timeline below to expand specific outcomes and technologies.",
      developer:
        "Here is Dete's engineering progression across full-stack TypeScript, AWS serverless systems, and applied GenAI. Each role below expands to show the production stack and concrete technical deliverables.",
      interviewer:
        "Dete's career trajectory moves from full-stack web delivery to owning end-to-end AWS serverless migrations, hybrid enterprise search systems, and Bedrock GenAI orchestration. Expand any role below to inspect technical scope and system ownership.",
      client:
        "Dete partners with engineering and product leaders to modernize cloud platforms and ship practical Generative AI features—focusing on measurable cost savings, fast iteration, and dependable production systems. Expand any role below for concrete outcomes.",
    };

    return {
      content: introByPersona[persona],
      blocks: [
        {
          type: "impact_metrics",
          id: `metrics-exp-${Date.now()}`,
          title: "Career Impact Summary",
          footnote:
            "* Placeholder stats shown for Phase 1 mockup validation; verified metrics will be wired in Phase 2.",
          metrics: [
            {
              label: "Experience",
              value: "5+ yrs",
              detail: "Full-stack TypeScript, AWS Cloud & Applied AI",
            },
            {
              label: "Lambda Migration",
              value: "~40%*",
              detail: "Estimated idle compute reduction on bursty APIs",
              isPlaceholder: true,
            },
            {
              label: "Search Relevance",
              value: "Hybrid RAG",
              detail: "BM25 + vector retrieval with pre-query ACL enforcement",
            },
            {
              label: "AI Tooling",
              value: "Bedrock + MCP",
              detail: "Structured streaming UI & automated engineering workflows",
            },
          ],
        },
        {
          type: "experience_timeline",
          id: `timeline-exp-${Date.now()}`,
          title: "Interactive Career Timeline",
          roles: EXPERIENCE_ROLES,
        },
      ],
      followUps: [
        "What are Dete's core technical skills and certifications?",
        "Show me your most interesting AI projects.",
        "Explain your enterprise search architecture.",
      ],
    };
  }

  // ==========================================================================
  // Core Flow 2 (Developer): Most Interesting AI Projects
  // ==========================================================================
  if (
    q.includes("ai project") ||
    q.includes("interesting") ||
    q.includes("projects") ||
    q.includes("genai products") ||
    q.includes("shipped")
  ) {
    const introByPersona: Record<PersonaId, string> = {
      developer:
        "Here are my favorite **AI & Cloud engineering projects**—each built to solve a real production constraint rather than act as a toy wrapper. Below you'll find the project cards, the target adaptive-UI runtime flow, and the schema registry pattern powering this interface.",
      recruiter:
        "Dete focuses on **practical, production-ready AI applications**—including enterprise knowledge search, developer workflow automation with MCP, and this adaptive conversational portfolio. Here is a structured overview of her flagship work.",
      interviewer:
        "These projects highlight key engineering themes: **declarative schema-driven UI rendering**, **ACL-safe hybrid retrieval**, and **bounded MCP tool execution**. Each card summarizes the architecture and trade-offs.",
      client:
        "Here are representative AI and cloud products Dete has designed and delivered—each focused on solving a concrete operational problem (internal knowledge search, cloud cost reduction, and workflow automation) without over-engineering.",
    };

    return {
      content: introByPersona[persona],
      blocks: [
        {
          type: "project_cards",
          id: `projects-${Date.now()}`,
          title: "Featured AI & Cloud Projects",
          projects: PORTFOLIO_PROJECTS,
        },
        AI_PROJECTS_PREVIEW_DIAGRAM,
        STREAMING_UI_CODE_BLOCK,
      ],
      followUps: [
        "Explain your enterprise search architecture.",
        "How do you build MCP automation tools for engineering workflows?",
        "How do you handle hallucinations, latency, and cost in Bedrock apps?",
      ],
    };
  }

  // ==========================================================================
  // Core Flow 3 (Technical Interviewer): Enterprise Search Architecture
  // ==========================================================================
  if (
    q.includes("enterprise search") ||
    q.includes("search architecture") ||
    q.includes("rag") ||
    q.includes("opensearch")
  ) {
    const introByPersona: Record<PersonaId, string> = {
      interviewer:
        "Enterprise search fails quickly if you treat it as a naive vector lookup. Internal engineering teams search for **exact identifiers** (error codes, ticket keys, IAM actions) just as often as conceptual questions—and **access control must be enforced before any chunk reaches the LLM**.\n\nHere is the system architecture, step-by-step data flow, and the core trade-offs I made.",
      developer:
        "Here is how the **Enterprise Hybrid Search & RAG** stack fits together on AWS: OpenSearch handles BM25 + k-NN retrieval with pre-query ACL filters, Lambda orchestrates Reciprocal Rank Fusion, and Amazon Bedrock streams grounded citations.",
      recruiter:
        "Dete designed an **Enterprise Hybrid Search & RAG assistant** that lets employees find accurate answers across internal documentation while strictly respecting document permissions. Below is a visual breakdown of the system and why each design choice mattered.",
      client:
        "Teams waste hours hunting through scattered docs and tickets—and generic AI chatbots risk leaking restricted information. Dete designed a **permission-aware Enterprise Search & AI assistant** that gives fast, cited answers while enforcing company access controls from day one.",
    };

    return {
      content: introByPersona[persona],
      blocks: [
        {
          ...ENTERPRISE_SEARCH_DIAGRAM_BLOCK,
          id: `arch-es-${Date.now()}`,
        },
        {
          ...ENTERPRISE_SEARCH_TRADEOFF_BLOCK,
          id: `tradeoff-es-${Date.now()}`,
        },
      ],
      followUps: [
        "How do you handle hallucinations, latency, and cost in Bedrock apps?",
        "Walk me through the trade-offs in your AWS Lambda migration.",
        "Show me your most interesting AI projects.",
      ],
    };
  }

  // ==========================================================================
  // Additional Flow: Skills & Certifications
  // ==========================================================================
  if (q.includes("skill") || q.includes("cert") || q.includes("tech stack")) {
    return {
      content:
        "Dete's technical profile centers on **TypeScript full-stack engineering**, **AWS serverless infrastructure**, and **production Generative AI on Amazon Bedrock**.",
      blocks: [
        {
          type: "skills_certs",
          id: `skills-${Date.now()}`,
          title: "Skills Matrix & AWS Certifications",
          groups: SKILL_GROUPS,
          certifications: CERTIFICATIONS,
        },
      ],
      followUps: [
        "Tell me about Dete's professional experience.",
        "Show me your most interesting AI projects.",
      ],
    };
  }

  // ==========================================================================
  // Additional Flow: MCP Automation
  // ==========================================================================
  if (q.includes("mcp") || q.includes("automation")) {
    return {
      content:
        "For **Model Context Protocol (MCP)** automation, I focus on deterministic tool contracts and tight context budgets. Instead of exposing raw REST endpoints to an agent, each MCP tool validates inputs with **Zod**, executes scoped queries, and returns clean, minimal JSON.",
      blocks: [
        {
          type: "code_snippet",
          id: `code-mcp-${Date.now()}`,
          title: "MCP Tool Contract with Input Validation",
          language: "typescript",
          filename: "mcp/tools/storyContext.ts",
          caption:
            "Returning normalized payloads prevents token bloat and keeps agent tool-calling predictable.",
          code: `import { z } from "zod";

export const getTicketContext = {
  name: "get_ticket_context",
  inputSchema: z.object({
    issueKey: z.string().regex(/^[A-Z]+-\\d+$/),
    includeLinkedPrs: z.boolean().default(true),
  }),
  async run({ issueKey, includeLinkedPrs }: { issueKey: string; includeLinkedPrs: boolean }) {
    const issue = await jiraClient.fetchIssue(issueKey);
    return {
      key: issue.key,
      summary: issue.summary,
      acceptanceCriteria: issue.acList,
      linkedPrs: includeLinkedPrs ? await githubClient.findByKey(issueKey) : [],
    };
  },
};`,
        },
        {
          type: "tradeoff_matrix",
          id: `tradeoff-mcp-${Date.now()}`,
          title: "MCP Tool Design Decisions",
          chosenHeader: "Task-Oriented MCP Tools",
          alternativeHeader: "1:1 Raw REST API Wrappers",
          rows: [
            {
              dimension: "Context Efficiency",
              chosen: "Curated JSON fields (<1KB per call)",
              alternative: "Full upstream API payloads (20KB+)",
              rationale: "Keeps LLM reasoning focused and lowers per-turn token latency.",
            },
            {
              dimension: "Safety",
              chosen: "Read-only by default; explicit write guards",
              alternative: "Unrestricted mutating endpoints",
              rationale: "Prevents accidental state mutations during exploratory agent runs.",
            },
          ],
        },
      ],
      followUps: [
        "Show me your most interesting AI projects.",
        "Explain your enterprise search architecture.",
      ],
    };
  }

  // ==========================================================================
  // Additional Flow: Streaming UI / Typed Blocks
  // ==========================================================================
  if (q.includes("streaming") || q.includes("typed ui") || q.includes("adaptive")) {
    return {
      content:
        "This mockup demonstrates a **schema-driven Adaptive UI** pattern. Instead of asking an LLM to output raw HTML or brittle JSX, the model streams Markdown prose alongside validated JSON block payloads that map to a closed React component registry.\n\nWhen Phase 2 connects **Amazon Bedrock**, only the transport layer swaps from mocked JSON to Bedrock's `ConverseStream` tool-use events—the rendering registry stays identical.",
      blocks: [AI_PROJECTS_PREVIEW_DIAGRAM, STREAMING_UI_CODE_BLOCK],
      followUps: [
        "Explain your enterprise search architecture.",
        "How do you handle hallucinations, latency, and cost in Bedrock apps?",
      ],
    };
  }

  // ==========================================================================
  // Additional Flow: AWS Lambda Migration
  // ==========================================================================
  if (q.includes("lambda") || q.includes("migration") || q.includes("serverless")) {
    return {
      content:
        "When migrating legacy APIs to **AWS Lambda**, the hardest part is rarely the code—it is preserving **local developer velocity**, **observability**, and **safe rollback paths**.\n\nBy keeping Fastify 5 as the HTTP router and mounting it via `@fastify/aws-lambda`, teams get instant local reloads alongside serverless pay-per-request scaling.",
      blocks: [
        {
          type: "impact_metrics",
          id: `metrics-lambda-${Date.now()}`,
          title: "Migration Outcomes (Illustrative Placeholders)",
          footnote: "* Placeholder metrics for Phase 1 mockup review.",
          metrics: [
            {
              label: "Idle Compute Cost",
              value: "-40%*",
              detail: "Eliminated underutilized always-on staging & burst nodes",
              isPlaceholder: true,
            },
            {
              label: "Deployment Time",
              value: "<3 min*",
              detail: "Parameterized AWS SAM pipelines per environment",
              isPlaceholder: true,
            },
            {
              label: "Rollback Window",
              value: "<60 sec",
              detail: "API Gateway weighted alias shifting",
            },
          ],
        },
        {
          type: "tradeoff_matrix",
          id: `tradeoff-lambda-${Date.now()}`,
          title: "Serverless Migration Trade-offs",
          chosenHeader: "Fastify + @fastify/aws-lambda",
          alternativeHeader: "Containerized ECS Fargate",
          rows: [
            {
              dimension: "Traffic Pattern",
              chosen: "Spiky / unpredictable API load",
              alternative: "Steady 24/7 high-concurrency load",
              rationale:
                "Lambda scales to zero overnight and absorbs bursts without capacity planning.",
            },
            {
              dimension: "Operational Overhead",
              chosen: "Managed runtime + SAM templates",
              alternative: "Cluster, ALB, task scaling policies",
              rationale:
                "Frees a small engineering team to ship product features instead of patching hosts.",
            },
          ],
        },
      ],
      followUps: [
        "Explain your enterprise search architecture.",
        "Tell me about Dete's professional experience.",
      ],
    };
  }

  // ==========================================================================
  // Additional Flow: Bedrock Guardrails / Hallucinations / Cost
  // ==========================================================================
  if (
    q.includes("hallucination") ||
    q.includes("latency") ||
    q.includes("cost") ||
    q.includes("bedrock") ||
    q.includes("guardrail")
  ) {
    return {
      content:
        "Running **Amazon Bedrock** in production requires treating **cost, latency, and grounding** as first-class architectural constraints rather than afterthoughts.",
      blocks: [
        {
          type: "tradeoff_matrix",
          id: `tradeoff-bedrock-${Date.now()}`,
          title: "Production GenAI Reliability Controls",
          chosenHeader: "Production Safeguard",
          alternativeHeader: "Failure Mode Prevented",
          rows: [
            {
              dimension: "Cost Control",
              chosen: "Atomic DynamoDB daily usage & visitor rate cap",
              alternative: "Unbounded LLM spend from traffic spikes or abuse",
              rationale: "Fails closed before calling Bedrock when daily caps are hit.",
            },
            {
              dimension: "Grounding",
              chosen: "Citation-required prompts + pre-filtered RAG chunks",
              alternative: "Confident hallucinations on internal policies",
              rationale:
                "Every claim links back to a retrieved source document or explicitly declines.",
            },
            {
              dimension: "Perceived Latency",
              chosen: "SSE token streaming + progressive UI blocks",
              alternative: "5–8s blank spinner waiting for full JSON",
              rationale:
                "Users start reading within ~500ms while structured blocks hydrate smoothly.",
            },
          ],
        },
      ],
      followUps: [
        "Explain your enterprise search architecture.",
        "Show me how you structure streaming AI responses with typed UI blocks.",
      ],
    };
  }

  // ==========================================================================
  // Graceful Persona-Aware Fallback for Any Free-Form Prompt
  // ==========================================================================
  const fallbackByPersona: Record<PersonaId, string> = {
    recruiter: `Thanks for asking about **"${prompt}"**. In this Phase 1 interactive mockup, responses are powered by curated local data rather than a live Amazon Bedrock backend.\n\nFrom a **Recruiter** lens, Dete's strongest fit is in **Senior Full-Stack, AWS Serverless, and Applied AI Engineering** roles. Try one of the suggested follow-ups below to inspect her interactive career timeline, impact metrics, or AWS certifications.`,
    developer: `Good question on **"${prompt}"**! Since this is the **Phase 1 frontend mockup**, I'm simulating the streaming engine locally before wiring up Amazon Bedrock in Phase 2.\n\nFrom a **Developer** perspective, you can explore the schema-driven Adaptive UI registry, MCP tool patterns, or featured repositories using the follow-up chips below.`,
    interviewer: `Regarding **"${prompt}"** — this Phase 1 prototype uses structured mock payloads to validate the conversational UX before connecting the live Bedrock backend.\n\nFor a **Technical Interview** deep dive, try asking about the **Enterprise Search architecture**, **AWS Lambda migration trade-offs**, or **Bedrock cost & hallucination guardrails** below.`,
    client: `Great question on **"${prompt}"**. From a **Founder / Client** perspective, Dete focuses on shipping practical AWS cloud and Generative AI systems with clear cost controls and fast iteration.\n\nTry one of the suggested prompts below to explore shipped AI products, cloud migration ROI, or production reliability safeguards.`,
  };

  return {
    content: fallbackByPersona[persona],
    blocks: [
      {
        type: "skills_certs",
        id: `skills-fallback-${Date.now()}`,
        title: "Quick Capability Reference",
        groups: [SKILL_GROUPS[0], SKILL_GROUPS[1]],
        certifications: CERTIFICATIONS.slice(0, 2),
      },
    ],
    followUps: [
      "Tell me about Dete's professional experience.",
      "Show me your most interesting AI projects.",
      "Explain your enterprise search architecture.",
    ],
  };
}
