"use client";

export interface FollowUpChipsProps {
  prompts: string[];
  onSelect: (prompt: string) => void;
}

export function FollowUpChips({ prompts, onSelect }: FollowUpChipsProps) {
  if (prompts.length === 0) {
    return null;
  }

  return (
    <div
      role="group"
      aria-label="Suggested follow-up questions"
      data-testid="follow-up-chips"
      className="flex flex-wrap gap-2"
    >
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          onClick={() => onSelect(prompt)}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-left text-[13px] text-[var(--fg-primary)] transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]"
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}
