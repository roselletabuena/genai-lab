"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  FlaskConical,
  GitBranch,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import {
  AI_LAB_EXPERIMENTS,
  CERTIFICATIONS,
  ENGINEER_PROFILE,
  ENGINEERING_INSIGHTS,
  EXPERIENCE_ROLES,
  GITHUB_REPOS,
  PORTFOLIO_PROJECTS,
  SKILL_GROUPS,
} from "@/lib/mockup/mockPortfolioData";
import type { NavSection, ProjectCardItem } from "@/lib/mockup/types";
import { ExperienceTimelineBlock } from "./adaptive/ExperienceTimelineBlock";
import { SkillsCertsBlock } from "./adaptive/SkillsCertsBlock";

interface PortfolioViewsProps {
  section: Exclude<NavSection, "chat">;
  onAskInChat: (prompt: string) => void;
}

const PROJECT_CATEGORIES: Array<"All" | ProjectCardItem["category"]> = [
  "All",
  "GenAI",
  "Search",
  "Cloud & AWS",
  "Automation",
];

export function PortfolioViews({ section, onAskInChat }: PortfolioViewsProps) {
  const [selectedCategory, setSelectedCategory] = useState<"All" | ProjectCardItem["category"]>(
    "All"
  );

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-8">
      <div className="max-w-[880px] mx-auto space-y-8">
        {section === "about" && (
          <>
            <header className="space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <p className="text-[12.5px] font-mono text-teal-700 dark:text-teal-400">
                {ENGINEER_PROFILE.brandHandle} / about
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                {ENGINEER_PROFILE.fullName} ({ENGINEER_PROFILE.displayName})
              </h1>
              <p className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300 max-w-2xl">
                {ENGINEER_PROFILE.bio}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/40 px-3 py-1 text-[12px] text-teal-800 dark:text-teal-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  {ENGINEER_PROFILE.availability}
                </span>
                <button
                  type="button"
                  onClick={() => onAskInChat("Tell me about Dete's professional experience.")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#141820] px-3 py-1 text-[12px] font-medium text-zinc-800 dark:text-zinc-200 hover:border-teal-600/60 transition-colors"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                  Discuss background in Chat
                </button>
              </div>
            </header>

            <section className="space-y-4">
              <h2 className="text-[16px] font-semibold text-zinc-950 dark:text-zinc-50">
                Engineering philosophy
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {ENGINEER_PROFILE.philosophy.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] p-4 space-y-2"
                  >
                    <h3 className="text-[14px] font-semibold text-zinc-950 dark:text-zinc-50 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-[16px] font-semibold text-zinc-950 dark:text-zinc-50">
                Current focus areas
              </h2>
              <div className="flex flex-wrap gap-2">
                {ENGINEER_PROFILE.focusAreas.map((area) => (
                  <span
                    key={area}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] px-3 py-1.5 text-[13px] text-zinc-700 dark:text-zinc-300"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </section>
          </>
        )}

        {section === "experience" && (
          <>
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <div className="space-y-2">
                <p className="text-[12.5px] font-mono text-teal-700 dark:text-teal-400">
                  {ENGINEER_PROFILE.brandHandle} / experience
                </p>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  Experience &amp; Career Impact
                </h1>
                <p className="text-[14.5px] text-zinc-600 dark:text-zinc-400 max-w-xl">
                  Roles across AWS serverless modernization, enterprise hybrid search, and applied
                  Generative AI. Expand any role to inspect deliverables.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAskInChat("Tell me about Dete's professional experience.")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#141820] px-3.5 py-2 text-[13px] font-medium text-zinc-800 dark:text-zinc-200 hover:border-teal-600/60 transition-colors"
              >
                <MessageSquare className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                Summarize in Chat
              </button>
            </header>

            <ExperienceTimelineBlock
              data={{
                type: "experience_timeline",
                id: "view-exp-timeline",
                title: "Career History",
                roles: EXPERIENCE_ROLES,
              }}
            />

            <SkillsCertsBlock
              data={{
                type: "skills_certs",
                id: "view-exp-skills",
                title: "Core Stack & AWS Certifications",
                groups: SKILL_GROUPS,
                certifications: CERTIFICATIONS,
              }}
            />
          </>
        )}

        {section === "projects" && (
          <>
            <header className="space-y-3 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <p className="text-[12.5px] font-mono text-teal-700 dark:text-teal-400">
                {ENGINEER_PROFILE.brandHandle} / projects
              </p>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                    Selected Projects
                  </h1>
                  <p className="text-[14.5px] text-zinc-600 dark:text-zinc-400">
                    Filter by domain or open any project in the conversational workspace for an
                    architecture walkthrough.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PROJECT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                        selectedCategory === cat
                          ? "bg-teal-700 dark:bg-teal-500 text-white dark:text-zinc-950"
                          : "border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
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
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-[15.5px] font-semibold text-zinc-950 dark:text-zinc-50">
                        {project.name}
                      </h2>
                      <span className="shrink-0 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800/60 px-2.5 py-0.5 text-[11px] font-medium text-teal-700 dark:text-teal-300">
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
                        className="inline-flex items-center gap-1.5 font-medium text-teal-700 dark:text-teal-400 hover:underline underline-offset-4"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Ask AI about this
                      </button>
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                        >
                          Repo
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

        {section === "ai-lab" && (
          <>
            <header className="space-y-2 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <p className="text-[12.5px] font-mono text-teal-700 dark:text-teal-400">
                {ENGINEER_PROFILE.brandHandle} / ai-lab
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                AI Lab
              </h1>
              <p className="text-[14.5px] text-zinc-600 dark:text-zinc-400 max-w-2xl">
                Focused experiments across Amazon Bedrock tool-use, Model Context Protocol (MCP)
                servers, hybrid RAG evaluation, and DynamoDB spend guardrails.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {AI_LAB_EXPERIMENTS.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <FlaskConical className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                      <span className="rounded-full border border-zinc-200 dark:border-zinc-700 px-2.5 py-0.5 text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                        {exp.status}
                      </span>
                    </div>
                    <h2 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-50">
                      {exp.title}
                    </h2>
                    <p className="text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {exp.summary}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                    <div className="flex flex-wrap gap-1.5">
                      {exp.stack.map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onAskInChat(exp.promptToDiscuss)}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-teal-700 dark:text-teal-400 hover:underline underline-offset-4"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Explore pattern in Chat
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {section === "insights" && (
          <>
            <header className="space-y-2 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <p className="text-[12.5px] font-mono text-teal-700 dark:text-teal-400">
                {ENGINEER_PROFILE.brandHandle} / insights
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                Engineering Insights
              </h1>
              <p className="text-[14.5px] text-zinc-600 dark:text-zinc-400 max-w-2xl">
                System design notes and post-mortem takeaways from production AWS migrations, hybrid
                search pipelines, and GenAI UX experiments.
              </p>
            </header>

            <div className="space-y-4">
              {ENGINEERING_INSIGHTS.map((note) => (
                <article
                  key={note.id}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-teal-700 dark:text-teal-400">
                      <BookOpen className="h-3.5 w-3.5" />
                      {note.topic}
                    </span>
                    <span className="font-mono">
                      {note.date} • {note.readTime}
                    </span>
                  </div>
                  <h2 className="text-[16px] font-semibold text-zinc-950 dark:text-zinc-50">
                    {note.title}
                  </h2>
                  <p className="text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {note.summary}
                  </p>
                  <ul className="space-y-1.5 pt-1">
                    {note.keyTakeaways.map((point, idx) => (
                      <li
                        key={idx}
                        className="text-[13px] text-zinc-700 dark:text-zinc-300 flex items-start gap-2"
                      >
                        <span className="mt-2 h-1 w-1 rounded-full bg-teal-600 dark:bg-teal-400 shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => onAskInChat(note.promptToDiscuss)}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-teal-700 dark:text-teal-400 hover:underline underline-offset-4"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Ask AI for full architecture breakdown
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {section === "github" && (
          <>
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-6">
              <div className="space-y-2">
                <p className="text-[12.5px] font-mono text-teal-700 dark:text-teal-400">
                  {ENGINEER_PROFILE.brandHandle} / github
                </p>
                <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  GitHub Repositories
                </h1>
                <p className="text-[14.5px] text-zinc-600 dark:text-zinc-400 max-w-xl">
                  Curated showcase of representative repositories (mocked in Phase 1 prior to the
                  Phase 2 repository audit).
                </p>
              </div>
              <a
                href={ENGINEER_PROFILE.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#141820] px-3.5 py-2 text-[13px] font-medium text-zinc-800 dark:text-zinc-200 hover:border-teal-600/60 transition-colors"
              >
                <GitBranch className="h-4 w-4" />
                View GitHub Profile
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {GITHUB_REPOS.map((repo) => (
                <a
                  key={repo.id}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] p-5 flex flex-col justify-between gap-4 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[14px] font-semibold text-zinc-950 dark:text-zinc-50 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                        {repo.name}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 shrink-0" />
                    </div>
                    <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {repo.description}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {repo.topics.map((topic) => (
                        <span
                          key={topic}
                          className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[12px] text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: repo.languageColor }}
                        />
                        {repo.language}
                      </span>
                      <span className="font-mono text-[11px]">{repo.starsLabel}</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
