import type { ImpactMetricsData } from "../../adaptive-blocks";
import { BlockCard } from "./block-card";

export function ImpactMetricsBlock({ data }: { data: ImpactMetricsData }) {
  return (
    <BlockCard title={data.title} kind={data.type}>
      <div className="grid grid-cols-1 gap-px bg-zinc-100 sm:grid-cols-2 dark:bg-zinc-800/80">
        {data.metrics.map((metric, index) => (
          <div
            key={index}
            className="flex flex-col gap-1 bg-white p-4 sm:last:odd:col-span-2 dark:bg-[#18181B]"
          >
            <span className="text-[12px] text-zinc-500 dark:text-zinc-400">{metric.label}</span>
            <span className="text-xl font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-zinc-50">
              {metric.value}
            </span>
            <p className="mt-0.5 text-[12px] leading-snug text-zinc-600 dark:text-zinc-400">
              {metric.detail}
            </p>
          </div>
        ))}
      </div>
      {data.footnote && (
        <div className="border-t border-zinc-100 bg-zinc-50/80 px-4 py-2 text-[11px] text-zinc-500 dark:border-zinc-800/80 dark:bg-zinc-900/40 dark:text-zinc-400">
          {data.footnote}
        </div>
      )}
    </BlockCard>
  );
}
