"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "../hooks/use-theme";

export interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={compact ? label : undefined}
      className={[
        "inline-flex items-center rounded-md text-sm font-medium text-[var(--fg-muted)] transition-colors",
        "hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]",
        compact ? "h-9 w-9 justify-center" : "h-9 w-full justify-start gap-2.5 px-2.5",
      ].join(" ")}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      {!compact && <span className="truncate">{isDark ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}
