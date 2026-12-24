import type { CareerBlock } from "../../adaptive-blocks";
import { ArchitectureDiagramBlock } from "./architecture-diagram-block";
import { CodeSnippetBlock } from "./code-snippet-block";
import { ExperienceTimelineBlock } from "./experience-timeline-block";
import { ImpactMetricsBlock } from "./impact-metrics-block";
import { ProjectCardsBlock } from "./project-cards-block";
import { SkillsCertsBlock } from "./skills-certs-block";
import { TradeoffMatrixBlock } from "./tradeoff-matrix-block";

function renderBlock(block: CareerBlock) {
  switch (block.type) {
    case "impact_metrics":
      return <ImpactMetricsBlock data={block} />;
    case "experience_timeline":
      return <ExperienceTimelineBlock data={block} />;
    case "skills_certs":
      return <SkillsCertsBlock data={block} />;
    case "project_cards":
      return <ProjectCardsBlock data={block} />;
    case "architecture_diagram":
      return <ArchitectureDiagramBlock data={block} />;
    case "tradeoff_matrix":
      return <TradeoffMatrixBlock data={block} />;
    case "code_snippet":
      return <CodeSnippetBlock data={block} />;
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
