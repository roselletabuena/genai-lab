"use client";

import { useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import type { ExperienceTimelineBlockData } from "@/lib/mockup/types";

export function ExperienceTimelineBlock({ data }: { data: ExperienceTimelineBlockData }) {
  const [expandedId, setExpandedId] = useState<string>(data.roles[0]?.id ?? "");

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden">
      {data.title && (
        <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
          <h4 className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{data.title}</h4>
          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            experience_timeline
          </span>
        </div>
      )}
      <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
        {data.roles.map((role) => {
          const isOpen = expandedId === role.id;
          return (
            <div key={role.id} className="transition-colors">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? "" : role.id)}
                className="w-full text-left px-4 py-3.5 flex items-start justify-between gap-4 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-300"
                aria-expanded={isOpen}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 transition-colors ${
                      isOpen ? "bg-zinc-900 dark:bg-zinc-100" : "bg-zinc-300 dark:bg-zinc-600"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-zinc-950 dark:text-zinc-50 leading-snug">
                      {role.role}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">
                      <span>{role.company}</span>
                      <span aria-hidden="true">/</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {role.location}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[12px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                    {role.period}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-zinc-900 dark:text-zinc-100" : ""
                    }`}
                  />
                </div>
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pl-9 space-y-3">
                  <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {role.summary}
                  </p>
                  <ul className="space-y-1.5">
                    {role.highlights.map((item, i) => (
                      <li
                        key={i}
                        className="text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300 flex items-start gap-2"
                      >
                        <span className="mt-2 h-1 w-1 rounded-full bg-zinc-900 dark:bg-zinc-300 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {role.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-zinc-100 dark:bg-zinc-800/90 text-zinc-700 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-700/70"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
