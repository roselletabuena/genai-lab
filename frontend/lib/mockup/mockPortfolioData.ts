import type {
  AiLabExperiment,
  CertificationItem,
  EngineeringInsight,
  GithubRepoItem,
  PersonaConfig,
  PersonaId,
  ProjectCardItem,
  SkillGroup,
  TimelineRole,
} from "./types";

export const ENGINEER_PROFILE = {
  brandHandle: "api.roselle.dev",
  displayName: "Dete (Roselle)",
  fullName: "Roselle Tabuena",
  roleTitle: "Senior Software Engineer — Cloud & Applied AI",
  location: "Manila / Remote",
  availability: "Open to Staff / Senior Cloud & AI Engineering roles",
  bio: "Software engineer specializing in AWS serverless architectures, enterprise search systems, and applied Generative AI on Amazon Bedrock. I focus on turning complex cloud migrations and agentic workflows into dependable, maintainable production systems.",
  philosophy: [
    {
      title: "Boring reliability at the core, adaptive intelligence at the edge",
      detail:
        "Production AI systems fail when LLM orchestration is coupled tightly to fragile glue code. I separate deterministic contracts, typed schemas, and observable infrastructure from probabilistic model calls.",
    },
    {
      title: "Architecture is a sequence of explicit trade-offs",
      detail:
        "Every design choice—Lambda vs. containers, hybrid retrieval vs. pure vector search, streaming vs. batch—is documented with latency, cost, and operational ownership in mind.",
    },
    {
      title: "Small vertical slices over speculative frameworks",
      detail:
        "Whether migrating legacy workloads to AWS Lambda or wiring MCP automation servers, I prefer shipping testable, measurable increments with clear rollback paths.",
    },
  ],
  focusAreas: [
    "Amazon Bedrock & Structured LLM Systems",
    "AWS Serverless & Lambda Migrations",
    "Enterprise Hybrid Search & RAG Pipelines",
    "Model Context Protocol (MCP) Automation",
    "TypeScript, Node.js, Fastify & Next.js",
  ],
  socials: {
    github: "https://github.com/roselletabuena",
    linkedin: "https://linkedin.com/in/roselletabuena",
    email: "mailto:hello@roselle.dev",
  },
};

export const PERSONA_CONFIGS: Record<PersonaId, PersonaConfig> = {
  recruiter: {
    id: "recruiter",
    label: "Recruiter",
    shortLabel: "Recruiter",
    description:
      "I'm interested in your professional experience, career achievements, technical skills, and potential fit for a role.",
    welcomeHeadline: "Explore Dete's career impact and role fit",
    welcomeSubtext:
      "Ask about career progression, measurable outcomes, AWS cloud delivery, leadership scope, or technical certifications. Responses stay concise and business-focused.",
    toneSummary: "Concise, outcome-oriented, clear on scope and measurable impact",
    suggestedPrompts: [
      {
        label: "Professional experience",
        prompt: "Tell me about Dete's professional experience.",
        tag: "Timeline + Impact",
      },
      {
        label: "Core skills & AWS certs",
        prompt: "What are Dete's core technical skills and certifications?",
        tag: "Skills Matrix",
      },
      {
        label: "AWS migration outcomes",
        prompt: "Summarize Dete's AWS Lambda migration impact and team scope.",
        tag: "Business Impact",
      },
      {
        label: "AI product delivery",
        prompt: "What Generative AI products has Dete shipped?",
        tag: "Highlights",
      },
    ],
  },
  developer: {
    id: "developer",
    label: "Developer",
    shortLabel: "Developer",
    description:
      "I'm interested in your projects, technical implementations, architecture, code, and AI engineering experiments.",
    welcomeHeadline: "Inspect the stack, projects, and AI experiments",
    welcomeSubtext:
      "Dive into production TypeScript patterns, Amazon Bedrock streaming, MCP server integrations, and open-source repositories. Responses prioritize implementation details and code.",
    toneSummary: "Practical, code-first, direct about stacks and implementation details",
    suggestedPrompts: [
      {
        label: "Most interesting AI projects",
        prompt: "Show me your most interesting AI projects.",
        tag: "Projects + Code",
      },
      {
        label: "MCP automation workflow",
        prompt: "How do you build MCP automation tools for engineering workflows?",
        tag: "MCP + Snippet",
      },
      {
        label: "Bedrock streaming pattern",
        prompt: "Show me how you structure streaming AI responses with typed UI blocks.",
        tag: "Code Pattern",
      },
      {
        label: "Enterprise search stack",
        prompt: "Explain your enterprise search architecture.",
        tag: "Architecture",
      },
    ],
  },
  interviewer: {
    id: "interviewer",
    label: "Technical Interviewer",
    shortLabel: "Interviewer",
    description:
      "I want to understand your engineering decisions, system design approaches, technical trade-offs, and problem-solving capabilities.",
    welcomeHeadline: "Walk through system design and engineering trade-offs",
    welcomeSubtext:
      "Explore architecture decisions across enterprise search, AWS Lambda migrations, Bedrock RAG pipelines, and failure-mode handling. Responses emphasize trade-offs and scalability.",
    toneSummary: "Analytical, explicit about constraints, alternatives, and failure modes",
    suggestedPrompts: [
      {
        label: "Enterprise search architecture",
        prompt: "Explain your enterprise search architecture.",
        tag: "Diagram + Trade-offs",
      },
      {
        label: "AWS Lambda migration trade-offs",
        prompt: "Walk me through the trade-offs in your AWS Lambda migration.",
        tag: "System Design",
      },
      {
        label: "AI reliability & guardrails",
        prompt: "How do you handle hallucinations, latency, and cost in Bedrock apps?",
        tag: "Trade-offs",
      },
      {
        label: "Career & technical ownership",
        prompt: "Tell me about Dete's professional experience.",
        tag: "Scope & Depth",
      },
    ],
  },
  client: {
    id: "client",
    label: "Founder / Client",
    shortLabel: "Client",
    description:
      "I want to understand how you solve business problems, ship reliable AI products, and partner with product teams.",
    welcomeHeadline: "See how Dete turns AI & cloud ideas into shipped products",
    welcomeSubtext:
      "Ask about business outcomes, cloud cost reduction, AI reliability guardrails, and how Dete partners with founders and product teams. Plain English, zero unnecessary jargon.",
    toneSummary: "Outcome-driven, plain-English, focused on ROI and delivery speed",
    suggestedPrompts: [
      {
        label: "AI product delivery",
        prompt: "What Generative AI products has Dete shipped?",
        tag: "Products",
      },
      {
        label: "Cloud cost & migration ROI",
        prompt: "Summarize Dete's AWS Lambda migration impact and team scope.",
        tag: "Business Impact",
      },
      {
        label: "AI reliability & cost caps",
        prompt: "How do you handle hallucinations, latency, and cost in Bedrock apps?",
        tag: "Safeguards",
      },
      {
        label: "Enterprise search value",
        prompt: "Explain your enterprise search architecture.",
        tag: "Case Study",
      },
    ],
  },
};

export const EXPERIENCE_ROLES: TimelineRole[] = [
  {
    id: "role-senior-cloud-ai",
    role: "Senior Software Engineer — Cloud & Applied AI",
    company: "Enterprise SaaS Platform (Mock Placeholder)",
    period: "2023 — Present",
    location: "Remote",
    summary:
      "Leading architecture and delivery for internal GenAI workflows, enterprise search modernization, and serverless AWS platform services.",
    highlights: [
      "Architected an enterprise hybrid search and RAG assistant powered by Amazon Bedrock, combining lexical BM25 and dense vector retrieval with strict document-level access control.",
      "Designed and executed a phased migration of legacy monolithic API endpoints to AWS Lambda and API Gateway, cutting idle compute overhead and simplifying deployment pipelines.",
      "Built Model Context Protocol (MCP) automation tooling to connect developer workflows across Jira, GitHub, and internal runbooks.",
    ],
    technologies: [
      "TypeScript",
      "AWS Lambda",
      "Amazon Bedrock",
      "OpenSearch",
      "DynamoDB",
      "Fastify",
      "Next.js",
    ],
  },
  {
    id: "role-fullstack-aws",
    role: "Software Engineer — Full-Stack & Serverless",
    company: "Cloud Product Engineering Team (Mock Placeholder)",
    period: "2021 — 2023",
    location: "Manila / Hybrid",
    summary:
      "Built customer-facing web applications, event-driven backend APIs, and infrastructure-as-code templates for multi-tenant AWS workloads.",
    highlights: [
      "Delivered high-throughput REST and SSE services in Node.js/TypeScript backed by DynamoDB, SQS, and S3 with automated SAM deployments.",
      "Established shared contract packages and automated quality gates (strict TypeScript, integration testing, and LocalStack emulation) across frontend and backend squads.",
      "Partnered with product and design to ship responsive self-service dashboards and search experiences.",
    ],
    technologies: ["Node.js", "React", "AWS SAM", "SQS", "S3", "PostgreSQL", "Terraform"],
  },
  {
    id: "role-swe",
    role: "Software Engineer",
    company: "Digital Solutions Consultancy (Mock Placeholder)",
    period: "2019 — 2021",
    location: "Manila",
    summary:
      "Developed full-stack web applications and API integrations for enterprise clients undergoing cloud adoption.",
    highlights: [
      "Modernized legacy web portals into component-driven TypeScript frontends with measurable improvements in page load and maintainability.",
      "Implemented CI/CD pipelines and automated smoke test suites reducing manual release friction.",
    ],
    technologies: ["TypeScript", "React", "Node.js", "Docker", "AWS EC2", "GitHub Actions"],
  },
];

export const PORTFOLIO_PROJECTS: ProjectCardItem[] = [
  {
    id: "proj-conversational-portfolio",
    name: "api.roselle.dev — Adaptive AI Portfolio",
    tagline: "Schema-driven conversational portfolio with persona-adaptive UI rendering",
    description:
      "An AI-first software engineering portfolio where an LLM orchestrator selects typed React UI blocks (timelines, architecture diagrams, trade-off matrices) instead of generating raw HTML.",
    category: "GenAI",
    stack: ["Next.js 16", "React 19", "TypeScript", "Amazon Bedrock", "Fastify", "Tailwind v4"],
    status: "Phase 1 Interactive Mockup",
    githubUrl: "https://github.com/roselletabuena",
    demoLabel: "You are exploring it",
    architectureSummary:
      "Next.js UI → SSE Stream → Bedrock Converse Tool-Use → Typed Block Registry",
  },
  {
    id: "proj-enterprise-search",
    name: "Enterprise Hybrid Search & RAG Platform",
    tagline: "Permission-aware semantic + lexical search across internal knowledge bases",
    description:
      "Combines OpenSearch BM25 keyword precision with Bedrock Titan embeddings and Reciprocal Rank Fusion, enforcing document ACLs before chunk synthesis.",
    category: "Search",
    stack: ["Amazon Bedrock", "OpenSearch", "AWS Lambda", "Step Functions", "DynamoDB"],
    status: "Production Case Study",
    githubUrl: "https://github.com/roselletabuena",
    architectureSummary:
      "S3 Ingestion → Chunk/Embed Pipeline → Hybrid OpenSearch → Bedrock Rerank & Cite",
  },
  {
    id: "proj-mcp-automation",
    name: "MCP Engineering Automation Suite",
    tagline: "Model Context Protocol servers linking issue trackers, PRs, and runbooks",
    description:
      "A collection of typed MCP tools and workflow guards that automate Jira story context extraction, branch hygiene, and repository AST graph queries for AI coding agents.",
    category: "Automation",
    stack: ["TypeScript", "MCP SDK", "Node.js", "Graphify AST", "GitHub CLI"],
    status: "Active Experiment",
    githubUrl: "https://github.com/roselletabuena",
    architectureSummary: "IDE Agent ↔ MCP Server (Stdio/HTTP) ↔ Policy Guardrails ↔ External APIs",
  },
  {
    id: "proj-lambda-migration",
    name: "Zero-Downtime AWS Lambda Migration Kit",
    tagline: "Strangler-fig migration blueprint for legacy Node.js services to AWS Serverless",
    description:
      "Adapter layer using Fastify + @fastify/aws-lambda with dual-run traffic shadowing, DynamoDB rate limiting, and LocalStack parity for local verification.",
    category: "Cloud & AWS",
    stack: ["AWS Lambda", "API Gateway", "AWS SAM", "Fastify 5", "LocalStack"],
    status: "Production Pattern",
    githubUrl: "https://github.com/roselletabuena",
    architectureSummary: "API Gateway Canary → Legacy Compute / Lambda Adapter → Shared Contracts",
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    category: "Cloud & Serverless (AWS)",
    items: [
      { name: "AWS Lambda & API Gateway", level: "Core" },
      { name: "Amazon Bedrock", level: "Core" },
      { name: "DynamoDB & S3", level: "Core" },
      { name: "AWS SAM / IaC", level: "Production" },
      { name: "OpenSearch & SQS", level: "Production" },
    ],
  },
  {
    category: "Applied AI & Search",
    items: [
      { name: "RAG & Hybrid Retrieval", level: "Core" },
      { name: "Structured Outputs / Tool Use", level: "Core" },
      { name: "MCP Server Development", level: "Core" },
      { name: "Prompt Evaluation & Guardrails", level: "Production" },
    ],
  },
  {
    category: "Full-Stack Engineering",
    items: [
      { name: "TypeScript (Strict)", level: "Core" },
      { name: "Node.js & Fastify", level: "Core" },
      { name: "Next.js & React", level: "Core" },
      { name: "Go (Tooling / Runners)", level: "Exploring" },
    ],
  },
];

export const CERTIFICATIONS: CertificationItem[] = [
  {
    name: "AWS Certified Solutions Architect — Associate",
    issuer: "Amazon Web Services",
    year: "Active (Placeholder)",
    badgeCode: "SAA-C03",
  },
  {
    name: "AWS Certified Developer — Associate",
    issuer: "Amazon Web Services",
    year: "Active (Placeholder)",
    badgeCode: "DVA-C02",
  },
  {
    name: "AWS Certified AI Practitioner",
    issuer: "Amazon Web Services",
    year: "Active (Placeholder)",
    badgeCode: "AIF-C01",
  },
];

export const AI_LAB_EXPERIMENTS: AiLabExperiment[] = [
  {
    id: "lab-adaptive-ui",
    title: "Schema-Driven Adaptive UI Streaming",
    status: "Active",
    summary:
      "Streaming interleaved Markdown prose and validated JSON component blocks from Amazon Bedrock tool-use without allowing raw HTML generation.",
    stack: ["Amazon Bedrock", "Zod", "React 19", "SSE"],
    promptToDiscuss: "Show me how you structure streaming AI responses with typed UI blocks.",
  },
  {
    id: "lab-mcp-orchestrator",
    title: "MCP Workflow Guardrails & Context Routing",
    status: "Prototype",
    summary:
      "Designing deterministic read/write boundaries for MCP servers so coding agents can inspect tickets and architecture graphs safely.",
    stack: ["MCP SDK", "TypeScript", "AST Graph", "Node.js"],
    promptToDiscuss: "How do you build MCP automation tools for engineering workflows?",
  },
  {
    id: "lab-hybrid-rag",
    title: "Permission-Aware Hybrid RAG Evaluation",
    status: "Production Pattern",
    summary:
      "Benchmarking BM25 + dense vector fusion against pure semantic retrieval on technical documentation with strict citation verification.",
    stack: ["OpenSearch", "Bedrock Embeddings", "RRF", "TypeScript"],
    promptToDiscuss: "Explain your enterprise search architecture.",
  },
  {
    id: "lab-cost-cap",
    title: "DynamoDB Token & Daily Usage Circuit Breaker",
    status: "Production Pattern",
    summary:
      "Atomic DynamoDB counter middleware that enforces per-visitor and global daily Bedrock spend caps before invoking foundation models.",
    stack: ["DynamoDB", "Fastify", "AWS Lambda", "TypeScript"],
    promptToDiscuss: "How do you handle hallucinations, latency, and cost in Bedrock apps?",
  },
];

export const ENGINEERING_INSIGHTS: EngineeringInsight[] = [
  {
    id: "insight-hybrid-search",
    title: "Why Pure Vector Search Fails Enterprise Engineering Docs",
    date: "Case Study Note",
    readTime: "6 min read",
    topic: "Enterprise Search",
    summary:
      "Exact error codes, IAM policy keys, and service identifiers get blurred by dense embeddings alone. Pairing BM25 lexical matching with semantic vectors via Reciprocal Rank Fusion fixed both recall and precision.",
    keyTakeaways: [
      "Always filter by document ACLs before vector scoring, never as a post-LLM check.",
      "Separate ingestion chunking from query-time reranking so embeddings can be upgraded independently.",
      "Stream citations alongside partial answers to reduce perceived latency.",
    ],
    promptToDiscuss: "Explain your enterprise search architecture.",
  },
  {
    id: "insight-lambda-migration",
    title: "Strangler-Fig Migrations to AWS Lambda Without Breaking Local Dev",
    date: "Architecture Note",
    readTime: "5 min read",
    topic: "AWS Serverless",
    summary:
      "Running Fastify locally on port 3001 and wrapping the exact same app instance in @fastify/aws-lambda keeps developer feedback loops fast while unlocking serverless scaling.",
    keyTakeaways: [
      "Keep Lambda handlers thin; isolate business logic in framework-agnostic services.",
      "Measure p99 cold starts against provisioned concurrency cost before optimizing prematurely.",
      "Use LocalStack for DynamoDB/S3 parity in integration tests.",
    ],
    promptToDiscuss: "Walk me through the trade-offs in your AWS Lambda migration.",
  },
  {
    id: "insight-adaptive-ui",
    title: "Declarative Component Registries vs. LLM-Generated HTML",
    date: "AI Engineering Note",
    readTime: "4 min read",
    topic: "Applied GenAI",
    summary:
      "Letting an LLM emit raw HTML creates XSS risk, broken layouts, and inconsistent design systems. A closed registry of typed React components gives the model expressive layout power with zero visual drift.",
    keyTakeaways: [
      "Validate every block payload against a strict discriminated union schema.",
      "Fall back gracefully to clean Markdown if a structured block fails validation.",
      "Keep component payloads compact so streaming time-to-first-block stays low.",
    ],
    promptToDiscuss: "Show me how you structure streaming AI responses with typed UI blocks.",
  },
];

export const GITHUB_REPOS: GithubRepoItem[] = [
  {
    id: "repo-genai-lab",
    name: "genai-lab",
    description:
      "Full-stack Generative AI workbench combining Next.js 16, Fastify 5 on AWS Lambda, Amazon Bedrock streaming, and DynamoDB usage guardrails.",
    language: "TypeScript",
    languageColor: "#3178c6",
    topics: ["amazon-bedrock", "nextjs", "fastify", "aws-sam", "genai"],
    starsLabel: "Featured Monorepo",
    updated: "Active",
    url: "https://github.com/roselletabuena",
  },
  {
    id: "repo-mcp-toolkit",
    name: "mcp-workflow-toolkit",
    description:
      "Reusable Model Context Protocol servers and policy guards for automating engineering ticket context, PR hygiene, and codebase graph lookups.",
    language: "TypeScript",
    languageColor: "#3178c6",
    topics: ["mcp", "ai-agents", "automation", "developer-tools"],
    starsLabel: "Internal / OSS Pattern",
    updated: "Recent",
    url: "https://github.com/roselletabuena",
  },
  {
    id: "repo-hybrid-search-ref",
    name: "enterprise-hybrid-rag-blueprint",
    description:
      "Reference architecture for ACL-aware hybrid search combining OpenSearch BM25, Bedrock embeddings, and citation-verified answer synthesis.",
    language: "TypeScript",
    languageColor: "#3178c6",
    topics: ["opensearch", "rag", "enterprise-search", "aws-lambda"],
    starsLabel: "Architecture Blueprint",
    updated: "Recent",
    url: "https://github.com/roselletabuena",
  },
  {
    id: "repo-sandbox-runner",
    name: "docker-sandbox-runner",
    description:
      "Lightweight Go CLI that executes untrusted test suites inside isolated Docker containers with timeout enforcement and structured JSON envelopes.",
    language: "Go",
    languageColor: "#00ADD8",
    topics: ["golang", "docker", "testing", "sandboxing"],
    starsLabel: "CLI Utility",
    updated: "Recent",
    url: "https://github.com/roselletabuena",
  },
];
