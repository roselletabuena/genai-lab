"use client";

import { useState } from "react";
import { Code2 } from "lucide-react";
import type { UIBlock } from "@/lib/mockup/types";
import { ArchitectureDiagramBlock } from "./ArchitectureDiagramBlock";
import { CodeSnippetBlock } from "./CodeSnippetBlock";
import { ExperienceTimelineBlock } from "./ExperienceTimelineBlock";
import { ImpactMetricsBlock } from "./ImpactMetricsBlock";
import { ProjectCardsBlock } from "./ProjectCardsBlock";
import { SkillsCertsBlock } from "./SkillsCertsBlock";
import { TradeoffMatrixBlock } from "./TradeoffMatrixBlock";

interface AdaptiveBlockRegistryProps {
  blocks: UIBlock[];
  showSchemaInspector?: boolean;
}

function renderBlock(block: UIBlock) {
  switch (block.type) {
    case "impact_metrics":
      return <ImpactMetricsBlock data={block} />;
    case "experience_timeline":
      return <ExperienceTimelineBlock data={block} />;
    case "project_cards":
      return <ProjectCardsBlock data={block} />;
    case "architecture_diagram":
      return <ArchitectureDiagramBlock data={block} />;
    case "tradeoff_matrix":
      return <TradeoffMatrixBlock data={block} />;
    case "skills_certs":
      return <SkillsCertsBlock data={block} />;
    case "code_snippet":
      return <CodeSnippetBlock data={block} />;
    default: {
      const _exhaustive: never = block;
      void _exhaustive;
      return null;
    }
  }
}

export function AdaptiveBlockRegistry({
  blocks,
  showSchemaInspector = false,
}: AdaptiveBlockRegistryProps) {
  const [inspectId, setInspectId] = useState<string | null>(null);

  if (!blocks.length) return null;

  return (
    <div className="space-y-3.5 mt-3">
      {blocks.map((block) => (
        <div key={block.id} className="space-y-1.5">
          {renderBlock(block)}
          {showSchemaInspector && (
            <div className="flex flex-col items-end">
              <button
                type="button"
                onClick={() => setInspectId(inspectId === block.id ? null : block.id)}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                <Code2 className="h-3 w-3" />
                {inspectId === block.id ? "Hide block JSON" : `Inspect ${block.type} payload`}
              </button>
              {inspectId === block.id && (
                <pre className="mt-1.5 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-300 p-3 text-[11px] font-mono overflow-x-auto max-h-60">
                  {JSON.stringify(block, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
