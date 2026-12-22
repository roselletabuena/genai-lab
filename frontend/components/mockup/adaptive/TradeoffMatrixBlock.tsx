"use client";

import type { TradeoffMatrixBlockData } from "@/lib/mockup/types";

export function TradeoffMatrixBlock({ data }: { data: TradeoffMatrixBlockData }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
        <h4 className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{data.title}</h4>
        <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
          tradeoff_matrix
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-[12px] text-zinc-500 dark:text-zinc-400">
              <th className="py-2.5 px-4 font-medium w-[18%]">Dimension</th>
              <th className="py-2.5 px-4 font-medium w-[24%] text-zinc-900 dark:text-zinc-100">
                {data.chosenHeader}
              </th>
              <th className="py-2.5 px-4 font-medium w-[22%]">{data.alternativeHeader}</th>
              <th className="py-2.5 px-4 font-medium w-[36%]">Engineering rationale</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {data.rows.map((row, idx) => (
              <tr key={idx} className="align-top">
                <td className="py-3 px-4 font-medium text-zinc-900 dark:text-zinc-100">
                  {row.dimension}
                </td>
                <td className="py-3 px-4 text-zinc-900 dark:text-zinc-100 bg-zinc-50/80 dark:bg-zinc-900/50 font-medium">
                  {row.chosen}
                </td>
                <td className="py-3 px-4 text-zinc-500 dark:text-zinc-400">{row.alternative}</td>
                <td className="py-3 px-4 text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {row.rationale}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
