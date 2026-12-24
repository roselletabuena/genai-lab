"use client";

import type { ChatError } from "../chat-client";

export interface LimitNoticeProps {
  kind: Extract<ChatError["kind"], "rate_limited" | "daily_cap">;
  onOpenProfile: () => void;
  onOpenProjects: () => void;
}

const COPY: Record<LimitNoticeProps["kind"], string> = {
  rate_limited:
    "The chat is getting a lot of questions right now. Please wait a minute and try again. Your conversation is safe, and you can browse Profile & Resume or Projects in the meantime.",
  daily_cap:
    "The AI chat has reached its daily limit. Please come back tomorrow. Your conversation is safe, and you can still browse Profile & Resume or Projects.",
};

const BUTTON_CLASS =
  "rounded-md border border-[var(--border-subtle)] bg-[var(--bg-hover)] px-3 py-1.5 text-[13px] text-[var(--fg-primary)] transition-colors hover:bg-[var(--bg-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]";

export function LimitNotice({ kind, onOpenProfile, onOpenProjects }: LimitNoticeProps) {
  return (
    <div role="alert" data-testid="limit-notice" data-kind={kind} className="space-y-3">
      <p className="text-sm text-[var(--fg-primary)]">{COPY[kind]}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="limit-notice-profile"
          onClick={onOpenProfile}
          className={BUTTON_CLASS}
        >
          Profile &amp; Resume
        </button>
        <button
          type="button"
          data-testid="limit-notice-projects"
          onClick={onOpenProjects}
          className={BUTTON_CLASS}
        >
          Projects
        </button>
      </div>
    </div>
  );
}
