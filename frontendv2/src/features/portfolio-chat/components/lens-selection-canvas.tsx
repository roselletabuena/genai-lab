"use client";

import { useRef } from "react";
import { ArrowLeft, ArrowRight, Briefcase, Code2, Compass, Sparkles } from "lucide-react";
import { getLensById, LENS_CONFIG, type PersonaId } from "../lens-config";
import type { CanvasStep } from "../lens-state";

export interface LensSelectionCanvasProps {
  activeLens: PersonaId;
  canvasStep: CanvasStep;
  isSubmitting?: boolean;
  onSelectLens: (lens: PersonaId) => void;
  onChangeLens: () => void;
  onSubmitPrompt: (prompt: string, persona: PersonaId) => void | Promise<void>;
}

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]";

const LENS_ICONS: Record<PersonaId, React.ComponentType<{ className?: string }>> = {
  recruiter: Briefcase,
  developer: Code2,
  client: Compass,
};

export function LensSelectionCanvas({
  activeLens,
  canvasStep,
  isSubmitting = false,
  onSelectLens,
  onChangeLens,
  onSubmitPrompt,
}: LensSelectionCanvasProps) {
  const inFlightRef = useRef(false);
  const currentLens = getLensById(activeLens);

  const handlePromptClick = (promptText: string) => {
    if (isSubmitting || inFlightRef.current) {
      return;
    }
    inFlightRef.current = true;
    Promise.resolve(onSubmitPrompt(promptText, activeLens)).finally(() => {
      inFlightRef.current = false;
    });
  };

  if (canvasStep === "viewing-prompts") {
    return (
      <section className="mx-auto w-full max-w-[780px] space-y-7 pt-6 sm:pt-10 pb-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="change-lens-button"
              onClick={onChangeLens}
              className={[
                "inline-flex items-center gap-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-2.5 py-1 text-[12px] text-zinc-600 dark:text-zinc-300 transition-colors",
                "hover:text-zinc-950 dark:hover:text-zinc-50",
                FOCUS_RING_CLASS,
              ].join(" ")}
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              Change lens
            </button>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 text-[12px] font-medium text-zinc-900 dark:text-zinc-100">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{currentLens.canvasLabel} lens</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {currentLens.welcomeHeadline}
          </h1>
          <p className="max-w-2xl text-[14.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            {currentLens.welcomeSubtext}
          </p>
        </div>

        <div
          data-testid="suggested-prompts-grid"
          data-active-lens={activeLens}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {currentLens.prompts.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`prompt-card-${item.id}`}
              disabled={isSubmitting}
              onClick={() => handlePromptClick(item.prompt)}
              className={[
                "text-left rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 transition-all",
                "hover:border-zinc-900 dark:hover:border-zinc-500 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/70 disabled:cursor-not-allowed disabled:opacity-60",
                FOCUS_RING_CLASS,
              ].join(" ")}
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                  {item.label}
                </span>
                <span className="shrink-0 rounded bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                  {item.tag}
                </span>
              </div>
              <p className="text-[13px] leading-snug text-zinc-600 dark:text-zinc-400">
                {item.prompt}
              </p>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-[780px] space-y-7 pt-6 sm:pt-10 pb-6">
      <div className="max-w-2xl space-y-2.5">
        <p className="font-mono text-[12.5px] text-zinc-500 dark:text-zinc-400">
          Roselle Tabuena — Software Engineer
        </p>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Hello, welcome! How would you like to explore my portfolio?
        </h1>
        <p className="text-[14.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
          Pick a lens below to tailor the suggested questions and UI blocks—or just start typing in
          the composer underneath.
        </p>
      </div>

      <div data-testid="lens-cards-grid" className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {LENS_CONFIG.map((lens) => {
          const Icon = LENS_ICONS[lens.id];
          return (
            <button
              key={lens.id}
              type="button"
              data-testid={`lens-card-${lens.id}`}
              onClick={() => onSelectLens(lens.id)}
              className={[
                "group flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 text-left transition-all",
                "hover:border-zinc-900 dark:hover:border-zinc-400 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/70",
                FOCUS_RING_CLASS,
              ].join(" ")}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 transition-colors group-hover:text-zinc-950 dark:group-hover:text-white">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <ArrowRight
                    className="h-4 w-4 text-zinc-400 transition-all group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:group-hover:text-zinc-100"
                    aria-hidden="true"
                  />
                </div>
                <div className="space-y-1">
                  <h2 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-50">
                    {lens.canvasLabel}
                  </h2>
                  <p className="text-[12.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {lens.description}
                  </p>
                </div>
              </div>
              <div className="border-t border-zinc-100 dark:border-zinc-800 pt-2.5 text-[11.5px] text-zinc-500 dark:text-zinc-400">
                {lens.toneSummary}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
