import { z } from "zod";

/**
 * Closed registry of the career and technical blocks this client renders. Mirrors the wire contract in
 * `ai_services/portfolio/blocks.py`; any other kind or shape is rejected.
 */
const text = z.string().min(1);
const textList = z.array(text).min(1);

const ImpactMetricsSchema = z.strictObject({
  type: z.literal("impact_metrics"),
  id: text,
  title: text.optional(),
  footnote: text.optional(),
  metrics: z
    .array(
      z.strictObject({
        label: text,
        value: text,
        detail: text,
        isPlaceholder: z.boolean().optional(),
      })
    )
    .min(1),
});

const ExperienceTimelineSchema = z.strictObject({
  type: z.literal("experience_timeline"),
  id: text,
  title: text.optional(),
  roles: z
    .array(
      z.strictObject({
        id: text,
        role: text,
        company: text,
        period: text,
        location: text,
        summary: text,
        highlights: textList,
        technologies: textList,
      })
    )
    .min(1),
});

const SkillsCertsSchema = z.strictObject({
  type: z.literal("skills_certs"),
  id: text,
  title: text.optional(),
  groups: z
    .array(
      z.strictObject({
        category: text,
        items: z
          .array(z.strictObject({ name: text, level: z.enum(["Core", "Production", "Exploring"]) }))
          .min(1),
      })
    )
    .min(1),
  certifications: z
    .array(z.strictObject({ name: text, issuer: text, year: text, badgeCode: text }))
    .min(1),
});

const ProjectCardsSchema = z.strictObject({
  type: z.literal("project_cards"),
  id: text,
  title: text.optional(),
  projects: z
    .array(
      z.strictObject({
        id: text,
        name: text,
        tagline: text,
        description: text,
        category: z.enum(["GenAI", "Cloud & AWS", "Automation", "Search"]),
        stack: textList,
        status: text,
        githubUrl: text.optional(),
        demoLabel: text.optional(),
        architectureSummary: text.optional(),
      })
    )
    .min(1),
});

const ArchitectureDiagramSchema = z.strictObject({
  type: z.literal("architecture_diagram"),
  id: text,
  title: text,
  subtitle: text,
  nodes: z
    .array(
      z.strictObject({
        id: text,
        label: text,
        sublabel: text,
        layer: z.enum(["client", "edge", "compute", "ai", "data"]),
      })
    )
    .min(1),
  flowSteps: z.array(z.strictObject({ step: z.number().int(), title: text, detail: text })).min(1),
  scalabilityNotes: textList.optional(),
});

const TradeoffMatrixSchema = z.strictObject({
  type: z.literal("tradeoff_matrix"),
  id: text,
  title: text,
  chosenHeader: text,
  alternativeHeader: text,
  rows: z
    .array(z.strictObject({ dimension: text, chosen: text, alternative: text, rationale: text }))
    .min(1),
});

const CodeSnippetSchema = z.strictObject({
  type: z.literal("code_snippet"),
  id: text,
  title: text,
  language: text,
  filename: text,
  code: text,
  caption: text.optional(),
});

export const CareerBlockSchema = z.discriminatedUnion("type", [
  ImpactMetricsSchema,
  ExperienceTimelineSchema,
  ProjectCardsSchema,
  ArchitectureDiagramSchema,
  TradeoffMatrixSchema,
  SkillsCertsSchema,
  CodeSnippetSchema,
]);

export type CareerBlock = z.infer<typeof CareerBlockSchema>;
export type ImpactMetricsData = z.infer<typeof ImpactMetricsSchema>;
export type ExperienceTimelineData = z.infer<typeof ExperienceTimelineSchema>;
export type SkillsCertsData = z.infer<typeof SkillsCertsSchema>;
export type ProjectCardsData = z.infer<typeof ProjectCardsSchema>;
export type ArchitectureDiagramData = z.infer<typeof ArchitectureDiagramSchema>;
export type TradeoffMatrixData = z.infer<typeof TradeoffMatrixSchema>;
export type CodeSnippetData = z.infer<typeof CodeSnippetSchema>;

/** Returns the URL only when it parses as `https:`; model-produced links never get any other scheme. */
export function toSafeHttpsUrl(url: unknown): string | undefined {
  if (typeof url !== "string") {
    return undefined;
  }
  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

export function parseCareerBlock(raw: unknown): CareerBlock | null {
  const result = CareerBlockSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** Appends a block unless one with the same id is already there. */
export function appendBlock(blocks: CareerBlock[], block: CareerBlock): CareerBlock[] {
  return blocks.some((item) => item.id === block.id) ? blocks : [...blocks, block];
}

export function parseCareerBlocks(raw: unknown): CareerBlock[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.reduce<CareerBlock[]>((blocks, item: unknown) => {
    const block = parseCareerBlock(item);
    return block ? appendBlock(blocks, block) : blocks;
  }, []);
}
