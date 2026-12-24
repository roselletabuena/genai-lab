import { ArrowRight } from "lucide-react";
import { Fragment } from "react";
import type { ArchitectureDiagramData } from "../../adaptive-blocks";
import { BlockCard } from "./block-card";

export function ArchitectureDiagramBlock({ data }: { data: ArchitectureDiagramData }) {
  return (
    <BlockCard title={data.title} kind={data.type}>
      <div className="space-y-4 p-4">
        <p className="text-[12px] text-zinc-500 dark:text-zinc-400">{data.subtitle}</p>

        <div className="overflow-x-auto" data-testid="architecture-pipeline">
          <ul className="flex w-max items-center gap-2 pb-1">
            {data.nodes.map((node, index) => (
              <Fragment key={node.id}>
                {index > 0 && (
                  <li aria-hidden="true" className="text-zinc-400 dark:text-zinc-600">
                    <ArrowRight className="h-4 w-4" />
                  </li>
                )}
                <li
                  data-layer={node.layer}
                  className="w-32 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <div className="break-words text-[12px] font-medium text-zinc-900 dark:text-zinc-100">
                    {node.label}
                  </div>
                  <div className="break-words text-[11px] text-zinc-500 dark:text-zinc-400">
                    {node.sublabel}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                    {node.layer}
                  </div>
                </li>
              </Fragment>
            ))}
          </ul>
        </div>

        {data.flowSteps.length > 0 && (
          <ol className="space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
            {data.flowSteps.map((step) => (
              <li key={step.step} className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-900 font-mono text-[10px] text-white dark:bg-zinc-100 dark:text-zinc-950">
                  {step.step}
                </span>
                <div className="min-w-0">
                  <div className="break-words text-[12px] font-medium text-zinc-900 dark:text-zinc-100">
                    {step.title}
                  </div>
                  <div className="break-words text-[12px] text-zinc-600 dark:text-zinc-400">
                    {step.detail}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}

        {data.scalabilityNotes && data.scalabilityNotes.length > 0 && (
          <ul className="list-disc space-y-1 border-t border-zinc-100 pl-4 pt-3 text-[12px] text-zinc-600 dark:border-zinc-800/80 dark:text-zinc-400">
            {data.scalabilityNotes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        )}
      </div>
    </BlockCard>
  );
}
