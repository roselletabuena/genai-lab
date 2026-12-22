"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, GitBranch, Mail, MessageSquare, Sparkles } from "lucide-react";
import { ExperienceTimelineBlock } from "@/components/mockup/adaptive/ExperienceTimelineBlock";
import { SkillsCertsBlock } from "@/components/mockup/adaptive/SkillsCertsBlock";
import {
  CERTIFICATIONS,
  ENGINEER_PROFILE,
  EXPERIENCE_ROLES,
  PORTFOLIO_PROJECTS,
  SKILL_GROUPS,
} from "@/lib/portfolio/data";
import type { ProjectCardItem } from "@/lib/mockup/types";
import type { MvpNavSection } from "@/lib/portfolio/schema";

interface MvpViewsProps {
  section: Exclude<MvpNavSection, "chat">;
  onAskInChat: (prompt: string) => void;
}

const CATEGORIES: Array<"All" | ProjectCardItem["category"]> = [
  "All",
  "GenAI",
  "Search",
  "Cloud & AWS",
  "Automation",
];

export function MvpViews({ section, onAskInChat }: MvpViewsProps) {
  const [selectedCategory, setSelectedCategory] = useState<"All" | ProjectCardItem["category"]>(
    "All"
  );
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText("hello@roselle.dev");
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-8">
      <div className="max-w-[840px] mx-auto space-y-8">
        {section === "profile" && (
          <>
            <header className="space-y-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[12px] font-mono text-zinc-500 dark:text-zinc-400">
                    {ENGINEER_PROFILE.brandHandle}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
                    {ENGINEER_PROFILE.fullName}
                  </h1>
                  <p className="text-[14px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {ENGINEER_PROFILE.roleTitle} • {ENGINEER_PROFILE.location}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-3 py-1.5 text-[12.5px] font-medium text-zinc-700 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400 transition-colors"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100" />
                        Copied email
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        hello@roselle.dev
                      </>
                    )}
                  </button>
                  <a
                    href={ENGINEER_PROFILE.socials.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-3 py-1.5 text-[12.5px] font-medium text-zinc-700 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400 transition-colors"
                  >
                    <GitBranch className="h-3.5 w-3.5" />
                    GitHub
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <p className="text-[14.5px] leading-relaxed text-zinc-600 dark:text-zinc-300 max-w-2xl">
                {ENGINEER_PROFILE.bio}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 text-[12px] text-zinc-800 dark:text-zinc-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  {ENGINEER_PROFILE.availability}
                </span>
                <button
                  type="button"
                  onClick={() => onAskInChat("Tell me about Dete's professional experience.")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-3 py-1 text-[12px] font-medium text-zinc-800 dark:text-zinc-200 hover:border-zinc-900 dark:hover:border-zinc-400 transition-colors"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100" />
                  Ask AI about my experience
                </button>
              </div>
            </header>

            <ExperienceTimelineBlock
              data={{
                type: "experience_timeline",
                id: "mvp-profile-timeline",
                title: "Experience",
                roles: EXPERIENCE_ROLES,
              }}
            />

            <SkillsCertsBlock
              data={{
                type: "skills_certs",
                id: "mvp-profile-skills",
                title: "Technical Capabilities & AWS Certifications",
                groups: SKILL_GROUPS,
                certifications: CERTIFICATIONS,
              }}
            />

            <footer className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[13px] text-zinc-600 dark:text-zinc-400">
                Interested in collaborating or discussing a role?
              </div>
              <a
                href={ENGINEER_PROFILE.socials.email}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-950 px-3.5 py-1.5 text-[12.5px] font-medium hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
                Get in touch
              </a>
            </footer>
          </>
        )}

        {section === "projects" && (
          <>
            <header className="space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[12px] font-mono text-zinc-500 dark:text-zinc-400">
                    {ENGINEER_PROFILE.brandHandle} / projects
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Projects &amp; Architecture
                  </h1>
                  <p className="text-[14px] text-zinc-600 dark:text-zinc-400">
                    Filter by domain or launch any project directly in the AI workspace.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                        selectedCategory === cat
                          ? "bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-950"
                          : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PORTFOLIO_PROJECTS.filter(
                (p) => selectedCategory === "All" || p.category === selectedCategory
              ).map((project) => (
                <article
                  key={project.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-[15.5px] font-semibold text-zinc-950 dark:text-zinc-50">
                        {project.name}
                      </h2>
                      <span className="shrink-0 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                        {project.category}
                      </span>
                    </div>
                    <p className="text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {project.description}
                    </p>
                    {project.architectureSummary && (
                      <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800 px-3 py-2 text-[11.5px] font-mono text-zinc-600 dark:text-zinc-400">
                        {project.architectureSummary}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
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
                    <div className="flex items-center justify-between text-[12.5px]">
                      <button
                        type="button"
                        onClick={() =>
                          onAskInChat(
                            project.category === "Search"
                              ? "Explain your enterprise search architecture."
                              : project.category === "Automation"
                                ? "How do you build MCP automation tools for engineering workflows?"
                                : "Show me your most interesting AI projects."
                          )
                        }
                        className="inline-flex items-center gap-1.5 font-medium text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-4"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Walk through in Chat
                      </button>
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                        >
                          GitHub
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
