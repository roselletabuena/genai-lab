import { ExternalLink } from "lucide-react";
import { toSafeHttpsUrl, type ProjectCardsData } from "../../adaptive-blocks";
import { BlockCard } from "./block-card";

export function ProjectCardsBlock({ data }: { data: ProjectCardsData }) {
  return (
    <BlockCard title={data.title} kind={data.type}>
      <ul className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        {data.projects.map((project) => {
          const href = toSafeHttpsUrl(project.githubUrl);
          return (
            <li
              key={project.id}
              className="flex min-w-0 flex-col gap-2 rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-3 dark:border-zinc-800 dark:bg-zinc-900/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="break-words text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                    {project.name}
                  </div>
                  <div className="break-words text-[12px] text-zinc-500 dark:text-zinc-400">
                    {project.tagline}
                  </div>
                </div>
                <span className="shrink-0 rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                  {project.status}
                </span>
              </div>
              <p className="break-words text-[12px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                {project.description}
              </p>
              {project.architectureSummary && (
                <p className="break-words text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {project.architectureSummary}
                </p>
              )}
              <ul className="flex flex-wrap gap-1.5" aria-label="Stack">
                {project.stack.map((tech, index) => (
                  <li
                    key={index}
                    className="rounded border border-zinc-200 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>{project.category}</span>
                {href && (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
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
    </BlockCard>
  );
}
