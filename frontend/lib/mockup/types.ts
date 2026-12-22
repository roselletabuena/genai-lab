export type PersonaId = "recruiter" | "developer" | "interviewer" | "client";

export type NavSection =
  "chat" | "about" | "experience" | "projects" | "ai-lab" | "insights" | "github";

export interface PersonaConfig {
  id: PersonaId;
  label: string;
  shortLabel: string;
  description: string;
  welcomeHeadline: string;
  welcomeSubtext: string;
  toneSummary: string;
  suggestedPrompts: {
    label: string;
    prompt: string;
    tag: string;
  }[];
}

// ============================================================================
// Schema-Driven Adaptive UI Block Definitions (Future-Ready for Bedrock Tool Use)
// ============================================================================

export interface ImpactMetricItem {
  label: string;
  value: string;
  detail: string;
  isPlaceholder?: boolean;
}

export interface ImpactMetricsBlockData {
  type: "impact_metrics";
  id: string;
  title?: string;
  footnote?: string;
  metrics: ImpactMetricItem[];
}

export interface TimelineRole {
  id: string;
  role: string;
  company: string;
  period: string;
  location: string;
  summary: string;
  highlights: string[];
  technologies: string[];
}

export interface ExperienceTimelineBlockData {
  type: "experience_timeline";
  id: string;
  title?: string;
  roles: TimelineRole[];
}

export interface ProjectCardItem {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: "GenAI" | "Cloud & AWS" | "Automation" | "Search";
  stack: string[];
  status: string;
  githubUrl?: string;
  demoLabel?: string;
  architectureSummary?: string;
}

export interface ProjectCardsBlockData {
  type: "project_cards";
  id: string;
  title?: string;
  projects: ProjectCardItem[];
}

export interface ArchitectureNode {
  id: string;
  label: string;
  sublabel: string;
  layer: "client" | "edge" | "compute" | "ai" | "data";
}

export interface ArchitectureFlowStep {
  step: number;
  title: string;
  detail: string;
}

export interface ArchitectureDiagramBlockData {
  type: "architecture_diagram";
  id: string;
  title: string;
  subtitle: string;
  nodes: ArchitectureNode[];
  flowSteps: ArchitectureFlowStep[];
  scalabilityNotes?: string[];
}

export interface TradeoffRow {
  dimension: string;
  chosen: string;
  alternative: string;
  rationale: string;
}

export interface TradeoffMatrixBlockData {
  type: "tradeoff_matrix";
  id: string;
  title: string;
  chosenHeader: string;
  alternativeHeader: string;
  rows: TradeoffRow[];
}

export interface SkillGroup {
  category: string;
  items: {
    name: string;
    level: "Core" | "Production" | "Exploring";
  }[];
}

export interface CertificationItem {
  name: string;
  issuer: string;
  year: string;
  badgeCode: string;
}

export interface SkillsCertsBlockData {
  type: "skills_certs";
  id: string;
  title?: string;
  groups: SkillGroup[];
  certifications: CertificationItem[];
}

export interface CodeSnippetBlockData {
  type: "code_snippet";
  id: string;
  title: string;
  language: string;
  filename: string;
  code: string;
  caption?: string;
}

export type UIBlock =
  | ImpactMetricsBlockData
  | ExperienceTimelineBlockData
  | ProjectCardsBlockData
  | ArchitectureDiagramBlockData
  | TradeoffMatrixBlockData
  | SkillsCertsBlockData
  | CodeSnippetBlockData;

// ============================================================================
// Chat & Conversation State
// ============================================================================

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  personaContext?: PersonaId;
  blocks?: UIBlock[];
  followUps?: string[];
  isStreaming?: boolean;
}

export interface ConversationThread {
  id: string;
  title: string;
  updatedAt: string;
  category: string;
  messages: ChatMessage[];
}

// ============================================================================
// Traditional Portfolio View Types
// ============================================================================

export interface AiLabExperiment {
  id: string;
  title: string;
  status: "Active" | "Prototype" | "Production Pattern";
  summary: string;
  stack: string[];
  promptToDiscuss: string;
}

export interface EngineeringInsight {
  id: string;
  title: string;
  date: string;
  readTime: string;
  topic: string;
  summary: string;
  keyTakeaways: string[];
  promptToDiscuss: string;
}

export interface GithubRepoItem {
  id: string;
  name: string;
  description: string;
  language: string;
  languageColor: string;
  topics: string[];
  starsLabel: string;
  updated: string;
  url: string;
}

export interface MockupSettings {
  streamingSpeed: "normal" | "fast" | "instant";
  showSchemaInspector: boolean;
}
