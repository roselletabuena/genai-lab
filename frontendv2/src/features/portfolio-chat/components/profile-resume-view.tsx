"use client";

import { ExternalLink, Sparkles } from "lucide-react";
import type { PortfolioProfile } from "../portfolio-data";
import { ExperienceTimelineBlock } from "./blocks/experience-timeline-block";
import { SkillsCertsBlock } from "./blocks/skills-certs-block";
import { CopyEmailButton } from "./copy-email-button";

export interface ProfileResumeViewProps {
  profile: PortfolioProfile;
  onAskAi: () => void;
}

const SECTION_HEADING_CLASS = "text-[13px] font-medium text-[var(--fg-muted)]";

export function ProfileResumeView({ profile, onAskAi }: ProfileResumeViewProps) {
  const { roles, skillGroups, certifications } = profile;

  return (
    <div data-testid="profile-resume-view" className="mx-auto w-full max-w-3xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg-primary)]">
          {profile.name}
        </h1>
        <p className="max-w-[65ch] text-sm leading-6 text-[var(--fg-muted)]">{profile.bio}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <a
            href={profile.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--fg-primary)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]"
          >
            GitHub
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <span className="select-all break-all font-mono text-[13px] text-[var(--fg-muted)]">
            {profile.email}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyEmailButton email={profile.email} />
          <button
            type="button"
            onClick={onAskAi}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)] dark:bg-zinc-50 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Ask AI about my experience
          </button>
        </div>
      </header>

      {roles.length > 0 && (
        <section data-testid="profile-experience" className="space-y-2">
          <h2 className={SECTION_HEADING_CLASS}>Experience</h2>
          <ExperienceTimelineBlock
            data={{ type: "experience_timeline", id: "profile-experience", roles }}
          />
        </section>
      )}

      {skillGroups.length > 0 && (
        <section data-testid="profile-skills" className="space-y-2">
          <h2 className={SECTION_HEADING_CLASS}>Skills</h2>
          <SkillsCertsBlock
            data={{
              type: "skills_certs",
              id: "profile-skills",
              groups: skillGroups,
              certifications: [],
            }}
          />
        </section>
      )}

      {certifications.length > 0 && (
        <section data-testid="profile-certifications" className="space-y-2">
          <h2 className={SECTION_HEADING_CLASS}>AWS certifications</h2>
          <SkillsCertsBlock
            data={{
              type: "skills_certs",
              id: "profile-certifications",
              groups: [],
              certifications,
            }}
          />
        </section>
      )}
    </div>
  );
}
