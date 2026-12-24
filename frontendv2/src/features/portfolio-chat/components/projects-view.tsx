"use client";

import { useState } from "react";
import { ExternalLink, Sparkles } from "lucide-react";
import { toSafeHttpsUrl } from "../adaptive-blocks";
import {
  PROJECT_CATEGORIES,
  filterProjects,
  type PortfolioProject,
  type ProjectFilter,
} from "../portfolio-data";

export interface ProjectsViewProps {
  projects: PortfolioProject[];
  onWalkThrough: (project: PortfolioProject) => void;
}

const FILTERS: ProjectFilter[] = ["All", ...PROJECT_CATEGORIES];

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]";

export function ProjectsView({ projects, onWalkThrough }: ProjectsViewProps) {
  const [filter, setFilter] = useState<ProjectFilter>("All");
  const visible = filterProjects(projects, filter);

  return (
    <div data-testid="projects-view" className="mx-auto w-full max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg-primary)]">Projects</h1>
      <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            data-testid={`project-filter-${item === "All" ? "all" : item}`}
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
            className={[
              "rounded-full border px-3 py-1 text-[12.5px] transition-colors",
              filter === item
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-50 dark:bg-zinc-50 dark:text-zinc-950"
                : "border-[var(--border-subtle)] text-[var(--fg-muted)] hover:bg-[var(--bg-hover)]",
              FOCUS_RING_CLASS,
            ].join(" ")}
          >
            {item}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="text-sm text-[var(--fg-muted)]">No projects in this category yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visible.map((project) => {
            const href = toSafeHttpsUrl(project.githubUrl);
            return (
              <li
                key={project.id}
                data-testid={`project-card-${project.id}`}
                className="flex min-w-0 flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
              >
                <div className="min-w-0">
                  <h2 className="break-words text-sm font-medium text-[var(--fg-primary)]">
                    {project.name}
                  </h2>
                  <p className="text-[12px] text-[var(--fg-muted)]">{project.category}</p>
                </div>
                <ul className="flex flex-wrap gap-1.5" aria-label="Stack">
                  {project.stack.map((tech) => (
                    <li
                      key={tech}
                      className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <button
                    type="button"
                    data-testid={`project-walkthrough-${project.id}`}
                    onClick={() => onWalkThrough(project)}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200",
                      FOCUS_RING_CLASS,
                    ].join(" ")}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Walk through in Chat
                  </button>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--fg-primary)] underline-offset-2 hover:underline"
                    >
                      GitHub
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
