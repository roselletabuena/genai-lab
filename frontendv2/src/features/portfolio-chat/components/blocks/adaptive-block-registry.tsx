import type { CareerBlock } from "../../adaptive-blocks";
import { ExperienceTimelineBlock } from "./experience-timeline-block";
import { ImpactMetricsBlock } from "./impact-metrics-block";
import { SkillsCertsBlock } from "./skills-certs-block";

function renderBlock(block: CareerBlock) {
  switch (block.type) {
    case "impact_metrics":
      return <ImpactMetricsBlock data={block} />;
    case "experience_timeline":
      return <ExperienceTimelineBlock data={block} />;
    case "skills_certs":
      return <SkillsCertsBlock data={block} />;
    default: {
      const unreachable: never = block;
      return unreachable;
    }
  }
}

export function AdaptiveBlockRegistry({ blocks }: { blocks: readonly CareerBlock[] }) {
  if (blocks.length === 0) {
    return null;
  }

  return (
    <div data-testid="adaptive-blocks" className="mt-3 space-y-3.5">
      {blocks.map((block) => (
        <div key={block.id}>{renderBlock(block)}</div>
      ))}
    </div>
  );
}
