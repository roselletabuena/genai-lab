"use client";

import { Briefcase, Code2, Compass } from "lucide-react";
import { LENS_CONFIG, type PersonaId } from "../lens-config";

export interface LensSidebarSwitcherProps {
  activeLens: PersonaId;
  isCollapsed?: boolean;
  onSelectLens: (lens: PersonaId) => void;
}

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-surface)]";

const LENS_ICONS: Record<PersonaId, React.ComponentType<{ className?: string }>> = {
  recruiter: Briefcase,
  developer: Code2,
  client: Compass,
};

export function LensSidebarSwitcher({
  activeLens,
  isCollapsed = false,
  onSelectLens,
}: LensSidebarSwitcherProps) {
  if (isCollapsed) {
    return (
      <div
        role="radiogroup"
        aria-label="Exploration lens"
        data-testid="sidebar-lens-switcher"
        className="flex flex-col items-center gap-1"
      >
        {LENS_CONFIG.map((lens) => {
          const Icon = LENS_ICONS[lens.id];
          const isSelected = activeLens === lens.id;

          return (
            <button
              key={lens.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={lens.sidebarLabel}
              title={lens.sidebarLabel}
              data-testid={`sidebar-lens-${lens.id}`}
              onClick={() => onSelectLens(lens.id)}
              className={[
                "inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors",
                isSelected
                  ? "border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#18181B] text-zinc-950 dark:text-zinc-50 shadow-xs"
                  : "text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50",
                FOCUS_RING_CLASS,
              ].join(" ")}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-full space-y-1">
      <div className="px-1 text-[11px] font-medium text-zinc-500">Lens</div>
      <div
        role="radiogroup"
        aria-label="Exploration lens"
        data-testid="sidebar-lens-switcher"
        className="grid w-full grid-cols-3 gap-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 p-0.5"
      >
        {LENS_CONFIG.map((lens) => {
          const isSelected = activeLens === lens.id;

          return (
            <button
              key={lens.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-testid={`sidebar-lens-${lens.id}`}
              onClick={() => onSelectLens(lens.id)}
              className={[
                "rounded-md py-1 text-center text-[11.5px] font-medium transition-colors",
                isSelected
                  ? "bg-white dark:bg-[#18181B] text-zinc-950 dark:text-zinc-50 shadow-xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200",
                FOCUS_RING_CLASS,
              ].join(" ")}
            >
              {lens.sidebarLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
