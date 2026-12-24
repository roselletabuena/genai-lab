export type PersonaId = "recruiter" | "developer" | "client";

export const DEFAULT_PERSONA: PersonaId = "recruiter";

export interface SuggestedPrompt {
  readonly id: string;
  readonly label: string;
  readonly tag: string;
  readonly prompt: string;
}

export interface ExplorationLens {
  readonly id: PersonaId;
  readonly canvasLabel: string;
  readonly sidebarLabel: string;
  readonly description: string;
  readonly toneSummary: string;
  readonly welcomeHeadline: string;
  readonly welcomeSubtext: string;
  readonly prompts: readonly [
    SuggestedPrompt,
    SuggestedPrompt,
    SuggestedPrompt,
    SuggestedPrompt,
  ];
}

export const LENS_CONFIG: readonly [ExplorationLens, ExplorationLens, ExplorationLens] = [
  {
    id: "recruiter",
    canvasLabel: "Recruiter",
    sidebarLabel: "Recruiter",
    description:
      "I'm interested in your professional experience, career achievements, technical skills, and potential fit for a role.",
    toneSummary: "Concise, outcome-oriented, clear on scope and measurable impact",
    welcomeHeadline: "Explore Roselle's career impact and role fit",
    welcomeSubtext:
      "Ask about career progression, measurable outcomes, AWS cloud delivery, leadership scope, or technical certifications. Responses stay concise and business-focused.",
    prompts: [
      {
        id: "recruiter-1",
        label: "Professional experience",
        tag: "Timeline + Impact",
        prompt: "Give me a quick summary of Roselle's engineering background and biggest impacts.",
      },
      {
        id: "recruiter-2",
        label: "Cloud & AI leadership",
        tag: "Highlights",
        prompt: "What cloud and GenAI projects highlight Roselle's senior-level ownership?",
      },
      {
        id: "recruiter-3",
        label: "Core skills & AWS stack",
        tag: "Skills Matrix",
        prompt: "Which languages, frameworks, and AWS services does Roselle work with daily?",
      },
      {
        id: "recruiter-4",
        label: "Ideal next role",
        tag: "Role Fit",
        prompt: "What kind of engineering roles and team environments is Roselle best suited for?",
      },
    ],
  },
  {
    id: "developer",
    canvasLabel: "Developer",
    sidebarLabel: "Developer",
    description:
      "I'm interested in your projects, technical implementations, architecture, code, and AI engineering experiments.",
    toneSummary: "Practical, code-first, direct about stacks and implementation details",
    welcomeHeadline: "Inspect the stack, projects, and AI experiments",
    welcomeSubtext:
      "Dive into production TypeScript patterns, AWS serverless systems, FastAPI streaming, and open-source repositories. Responses prioritize implementation details and code.",
    prompts: [
      {
        id: "developer-1",
        label: "AWS & serverless design",
        tag: "Architecture",
        prompt: "What AWS serverless systems has Roselle built, and how are they architected?",
      },
      {
        id: "developer-2",
        label: "GenAI & agent pipelines",
        tag: "Streaming",
        prompt: "Walk me through Roselle's FastAPI streaming and agent workflow architecture.",
      },
      {
        id: "developer-3",
        label: "Testing & quality gates",
        tag: "Code Pattern",
        prompt: "How does Roselle approach automated testing, type safety, and CI guardrails?",
      },
      {
        id: "developer-4",
        label: "Code walkthrough",
        tag: "Trade-offs",
        prompt: "Show me a concrete technical tradeoff Roselle made in genai-lab.",
      },
    ],
  },
  {
    id: "client",
    canvasLabel: "Founder / Client",
    sidebarLabel: "Client",
    description:
      "I want to build a product or AI workflow and understand delivery speed, reliability, and business value.",
    toneSummary: "Direct, product-focused, clear on timelines, cost, and ROI",
    welcomeHeadline: "Plan a product build or practical AI workflow",
    welcomeSubtext:
      "Explore how Roselle takes ideas from early prototype to reliable production systems while keeping cloud and LLM costs under control.",
    prompts: [
      {
        id: "client-1",
        label: "Idea to working MVP",
        tag: "Delivery",
        prompt: "How quickly can Roselle take a product idea from concept to a working AI MVP?",
      },
      {
        id: "client-2",
        label: "Business value of AI",
        tag: "Use Cases",
        prompt: "What practical AI workflows has Roselle built that save teams time?",
      },
      {
        id: "client-3",
        label: "Reliability & cost control",
        tag: "Operations",
        prompt: "How does Roselle keep cloud and LLM-powered products reliable and cost-aware?",
      },
      {
        id: "client-4",
        label: "Working together",
        tag: "Collaboration",
        prompt: "What does collaborating with Roselle on a scoped engineering build look like?",
      },
    ],
  },
] as const;

/** The question "Ask AI about my experience" sends, whichever lens is selected. */
export const CAREER_OVERVIEW_PROMPT = LENS_CONFIG[0].prompts[0].prompt;

export function getLensById(id: PersonaId): ExplorationLens {
  const match = LENS_CONFIG.find((lens) => lens.id === id);
  return match ?? LENS_CONFIG[0];
}
