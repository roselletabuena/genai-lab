import { z } from "zod";

/**
 * Closed registry of the career blocks this client renders. Mirrors the wire contract in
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

export const CareerBlockSchema = z.discriminatedUnion("type", [
  ImpactMetricsSchema,
  ExperienceTimelineSchema,
  SkillsCertsSchema,
]);

export type CareerBlock = z.infer<typeof CareerBlockSchema>;
export type ImpactMetricsData = z.infer<typeof ImpactMetricsSchema>;
export type ExperienceTimelineData = z.infer<typeof ExperienceTimelineSchema>;
export type SkillsCertsData = z.infer<typeof SkillsCertsSchema>;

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
