"use client";

import { useId, useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import type { ExperienceTimelineData } from "../../adaptive-blocks";
import { BlockCard } from "./block-card";

export function ExperienceTimelineBlock({ data }: { data: ExperienceTimelineData }) {
  const baseId = useId();
  // Tracked by position: role ids are not guaranteed to be unique.
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <BlockCard title={data.title} kind={data.type}>
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
        {data.roles.map((role, index) => {
          const isOpen = openIndex === index;
          const panelId = `${baseId}-panel-${index}`;
          return (
            <div key={index}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="flex w-full items-start justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-zinc-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring-focus)] dark:hover:bg-zinc-800/40"
              >
                <span className="flex min-w-0 items-start gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full transition-colors ${
                      isOpen ? "bg-zinc-900 dark:bg-zinc-100" : "bg-zinc-300 dark:bg-zinc-600"
                    }`}
                  />
                  <span className="min-w-0">
                    <span className="block text-[14px] font-medium leading-snug text-zinc-950 dark:text-zinc-50">
                      {role.role}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">
                      <span>{role.company}</span>
                      <span aria-hidden="true">/</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {role.location}
                      </span>
                      <span className="font-mono tabular-nums">{role.period}</span>
                    </span>
                  </span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                    isOpen ? "rotate-180 text-zinc-900 dark:text-zinc-100" : "text-zinc-400"
                  }`}
                />
              </button>

              <div
                id={panelId}
                inert={!isOpen}
                className={`grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none ${
                  isOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="space-y-3 px-4 pb-4 pl-9">
                    <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {role.summary}
                    </p>
                    <ul className="space-y-1.5">
                      {role.highlights.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1 w-1 shrink-0 rounded-full bg-zinc-900 dark:bg-zinc-300"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {role.technologies.map((tech, i) => (
                        <span
                          key={i}
                          className="rounded-md border border-zinc-200/70 bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-700/70 dark:bg-zinc-800/90 dark:text-zinc-300"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </BlockCard>
  );
}
