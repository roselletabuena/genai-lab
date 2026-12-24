import type { TradeoffMatrixData } from "../../adaptive-blocks";
import { BlockCard } from "./block-card";

const HEAD = "px-3 py-2 text-left text-[11px] font-medium text-zinc-500 dark:text-zinc-400";
const CELL = "px-3 py-2 align-top text-[12px] text-zinc-700 dark:text-zinc-300";

export function TradeoffMatrixBlock({ data }: { data: TradeoffMatrixData }) {
  return (
    <BlockCard title={data.title} kind={data.type}>
      <div className="overflow-x-auto" data-testid="tradeoff-scroll">
        <table className="w-full min-w-[34rem] border-collapse">
          <thead className="border-b border-zinc-100 dark:border-zinc-800/80">
            <tr>
              <th scope="col" className={HEAD}>
                Dimension
              </th>
              <th scope="col" className={HEAD}>
                {data.chosenHeader}
              </th>
              <th scope="col" className={HEAD}>
                {data.alternativeHeader}
              </th>
              <th scope="col" className={HEAD}>
                Rationale
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {data.rows.map((row, index) => (
              <tr key={index}>
                <th
                  scope="row"
                  className={`${CELL} text-left font-medium text-zinc-900 dark:text-zinc-100`}
                >
                  {row.dimension}
                </th>
                <td className={CELL}>{row.chosen}</td>
                <td className={CELL}>{row.alternative}</td>
                <td className={CELL}>{row.rationale}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </BlockCard>
  );
}
