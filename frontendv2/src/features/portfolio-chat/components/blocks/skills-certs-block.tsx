import { Award } from "lucide-react";
import type { SkillsCertsData } from "../../adaptive-blocks";
import { BlockCard } from "./block-card";

export function SkillsCertsBlock({ data }: { data: SkillsCertsData }) {
  return (
    <BlockCard title={data.title} kind={data.type}>
      <div className="space-y-4 p-4">
        {data.groups.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.groups.map((group, index) => (
              <div key={index} className="space-y-2">
                <div className="text-[12px] font-medium text-zinc-800 dark:text-zinc-200">
                  {group.category}
                </div>
                <ul className="space-y-1.5">
                  {group.items.map((item, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between gap-2 rounded-md border border-zinc-200/60 bg-zinc-50 px-2.5 py-1.5 text-[12px] dark:border-zinc-800 dark:bg-zinc-900/60"
                    >
                      <span className="text-zinc-800 dark:text-zinc-200">{item.name}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          item.level === "Core"
                            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                            : "bg-zinc-200/70 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                      >
                        {item.level}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {data.certifications.length > 0 && (
          <div
            className={
              data.groups.length > 0
                ? "space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80"
                : undefined
            }
          >
            {data.groups.length > 0 && (
              <div className="text-[12px] font-medium text-zinc-700 dark:text-zinc-300">
                Certifications
              </div>
            )}
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {data.certifications.map((cert, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-2.5 dark:border-zinc-800 dark:bg-zinc-900/40"
                >
                  <Award
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-zinc-800 dark:text-zinc-200"
                  />
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium leading-snug text-zinc-900 dark:text-zinc-100">
                      {cert.name}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {cert.badgeCode} • {cert.year}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </BlockCard>
  );
}
