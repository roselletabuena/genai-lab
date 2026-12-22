"use client";

import { ArrowRight, Briefcase, Code2, Compass, Cpu, Moon, Sun, Terminal } from "lucide-react";
import { motion } from "motion/react";
import { ENGINEER_PROFILE, PERSONA_CONFIGS } from "@/lib/mockup/mockPortfolioData";
import type { PersonaId } from "@/lib/mockup/types";

interface PersonaOnboardingProps {
  onSelectPersona: (persona: PersonaId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const PERSONA_ICONS: Record<PersonaId, typeof Briefcase> = {
  recruiter: Briefcase,
  developer: Code2,
  interviewer: Cpu,
  client: Compass,
};

const PERSONA_ORDER: PersonaId[] = ["recruiter", "developer", "interviewer"];

export function PersonaOnboarding({
  onSelectPersona,
  isDark,
  onToggleTheme,
}: PersonaOnboardingProps) {
  return (
    <div className="min-h-screen w-full bg-[#FCFCFD] dark:bg-[#0C0E12] text-zinc-950 dark:text-zinc-50 flex flex-col justify-between transition-colors">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-lg bg-teal-700 dark:bg-teal-500 text-white dark:text-zinc-950 flex items-center justify-center">
            <Terminal className="h-3.5 w-3.5" />
          </div>
          <span className="font-mono text-[14px] font-medium tracking-tight text-zinc-900 dark:text-zinc-100">
            {ENGINEER_PROFILE.brandHandle}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] px-3 py-1.5 text-[12px] text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{isDark ? "Light" : "Dark"}</span>
        </button>
      </header>

      {/* Center Welcome Canvas */}
      <main className="w-full max-w-4xl mx-auto px-6 py-10 flex-1 flex flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="space-y-8"
        >
          <div className="space-y-3 max-w-2xl">
            <p className="text-[13px] font-mono text-teal-700 dark:text-teal-400">
              {ENGINEER_PROFILE.displayName} — {ENGINEER_PROFILE.roleTitle}
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.15] text-zinc-950 dark:text-zinc-50">
              Hello, welcome! How would you like to explore my portfolio?
            </h1>
            <p className="text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              Choose the lens that matches what you&apos;re looking for. The workspace adapts its
              prompts, tone, and structured visual components—and you can switch personas at any
              time without losing your conversation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PERSONA_ORDER.map((id) => {
              const persona = PERSONA_CONFIGS[id];
              const Icon = PERSONA_ICONS[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectPersona(id)}
                  className="group text-left rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] p-5 flex flex-col justify-between gap-5 hover:border-teal-600/70 dark:hover:border-teal-400/70 hover:bg-teal-50/20 dark:hover:bg-teal-950/15 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="h-9 w-9 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-700 dark:text-zinc-200 group-hover:border-teal-600/40 group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                        <Icon className="h-4 w-4" />
                      </div>
                      <ArrowRight className="h-4 w-4 text-zinc-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all" />
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="text-[16px] font-semibold text-zinc-950 dark:text-zinc-50">
                        {persona.label}
                      </h2>
                      <p className="text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                        &ldquo;{persona.description}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 text-[12px] text-zinc-500 dark:text-zinc-400">
                    {persona.toneSummary}
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>
      </main>

      {/* Quiet Footer */}
      <footer className="w-full max-w-5xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-[12px] text-zinc-500 dark:text-zinc-500">
        <span>Interactive Phase 1 Mockup — Simulated streaming &amp; local mock data</span>
        <span>No sign-in required</span>
      </footer>
    </div>
  );
}
