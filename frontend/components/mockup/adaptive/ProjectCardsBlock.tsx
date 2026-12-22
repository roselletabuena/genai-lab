"use client";

import { ArrowUpRight, Layers } from "lucide-react";
import type { ProjectCardsBlockData } from "@/lib/mockup/types";

export function ProjectCardsBlock({ data }: { data: ProjectCardsBlockData }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] overflow-hidden">
      {data.title && (
        <div className="px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
          <h4 className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">{data.title}</h4>
          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            project_cards
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-zinc-100 dark:bg-zinc-800/80">
        {data.projects.map((project) => (
          <div
            key={project.id}
            className="bg-white dark:bg-[#18181B] p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h5 className="text-[14px] font-semibold text-zinc-950 dark:text-zinc-50 leading-snug">
                    {project.name}
                  </h5>
                  <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {project.tagline}
                  </p>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                  {project.category}
                </span>
              </div>

              <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                {project.description}
              </p>

              {project.architectureSummary && (
                <div className="flex items-start gap-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800 px-2.5 py-1.5 text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                  <Layers className="h-3.5 w-3.5 mt-0.5 shrink-0 text-zinc-700 dark:text-zinc-300" />
                  <span>{project.architectureSummary}</span>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                  >
                    {tech}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between text-[12px] pt-1 border-t border-zinc-100 dark:border-zinc-800/70">
                <span className="text-zinc-500 dark:text-zinc-400">{project.status}</span>
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-4"
                  >
                    GitHub
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
