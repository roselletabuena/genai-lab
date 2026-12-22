"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { ArchitectureDiagramBlockData, ArchitectureNode } from "@/lib/mockup/types";

const LAYER_STYLES: Record<ArchitectureNode["layer"], string> = {
  client: "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70",
  edge: "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B]",
  compute: "border-zinc-400 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-900",
  ai: "border-zinc-900 dark:border-zinc-200 bg-zinc-100 dark:bg-zinc-800",
  data: "border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70",
};

export function ArchitectureDiagramBlock({ data }: { data: ArchitectureDiagramBlockData }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800/80 flex items-start justify-between gap-3">
        <div>
          <h4 className="text-[14px] font-semibold text-zinc-950 dark:text-zinc-50">
            {data.title}
          </h4>
          <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">{data.subtitle}</p>
        </div>
        <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 shrink-0">
          architecture_diagram
        </span>
      </div>

      {/* Visual Node Flow Pipeline */}
      <div className="p-4 bg-zinc-50/70 dark:bg-[#111113] border-b border-zinc-100 dark:border-zinc-800/80 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {data.nodes.map((node, index) => (
            <div key={node.id} className="flex items-center gap-2">
              <div
                className={`rounded-lg border px-3 py-2.5 min-w-[132px] ${LAYER_STYLES[node.layer]}`}
              >
                <div className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 mb-0.5">
                  {node.layer}
                </div>
                <div className="text-[13px] font-semibold text-zinc-950 dark:text-zinc-50 leading-tight">
                  {node.label}
                </div>
                <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 mt-0.5">
                  {node.sublabel}
                </div>
              </div>
              {index < data.nodes.length - 1 && (
                <ArrowRight className="h-4 w-4 text-zinc-400 dark:text-zinc-600 shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Sequential Data Flow Steps */}
      <div className="p-4 space-y-3">
        <div className="text-[12px] font-medium text-zinc-700 dark:text-zinc-300">
          Request & data flow
        </div>
        <ol className="space-y-2.5">
          {data.flowSteps.map((step) => (
            <li key={step.step} className="flex items-start gap-3 text-[13px]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-[11px] font-mono font-semibold text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700">
                {step.step}
              </span>
              <div className="leading-relaxed">
                <span className="font-medium text-zinc-900 dark:text-zinc-100">{step.title}: </span>
                <span className="text-zinc-600 dark:text-zinc-300">{step.detail}</span>
              </div>
            </li>
          ))}
        </ol>

        {data.scalabilityNotes && data.scalabilityNotes.length > 0 && (
          <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-1.5">
            <div className="text-[12px] font-medium text-zinc-700 dark:text-zinc-300">
              Scalability & security notes
            </div>
            {data.scalabilityNotes.map((note, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 text-[12px] leading-relaxed text-zinc-600 dark:text-zinc-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-zinc-700 dark:text-zinc-300" />
                <span>{note}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
