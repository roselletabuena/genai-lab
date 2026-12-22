"use client";

import type { ImpactMetricsBlockData } from "@/lib/mockup/types";

export function ImpactMetricsBlock({ data }: { data: ImpactMetricsBlockData }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden">
      {data.title && (
        <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
          <h4 className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{data.title}</h4>
          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            impact_metrics
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-100 dark:divide-zinc-800/80">
        {data.metrics.map((metric, idx) => (
          <div key={idx} className="p-4 flex flex-col gap-1">
            <span className="text-[12px] text-zinc-500 dark:text-zinc-400">{metric.label}</span>
            <span className="text-xl font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
              {metric.value}
            </span>
            <p className="text-[12px] leading-snug text-zinc-600 dark:text-zinc-400 mt-0.5">
              {metric.detail}
            </p>
          </div>
        ))}
      </div>
      {data.footnote && (
        <div className="px-4 py-2 bg-zinc-50/80 dark:bg-zinc-900/40 border-t border-zinc-100 dark:border-zinc-800/80 text-[11px] text-zinc-500 dark:text-zinc-400">
          {data.footnote}
        </div>
      )}
    </div>
  );
}
