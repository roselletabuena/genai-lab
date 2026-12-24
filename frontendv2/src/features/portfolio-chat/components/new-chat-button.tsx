"use client";

import { SquarePen } from "lucide-react";

export interface NewChatButtonProps {
  isCollapsed?: boolean;
  onNewChat: () => void;
}

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]";

export function NewChatButton({ isCollapsed = false, onNewChat }: NewChatButtonProps) {
  return (
    <button
      type="button"
      data-testid="new-chat-button"
      aria-label="New chat"
      aria-keyshortcuts="Control+K Meta+K"
      title="New chat (Ctrl/⌘ K)"
      onClick={onNewChat}
      className={[
        "flex w-full items-center gap-2 rounded-md border border-[var(--border-subtle)] px-2.5 py-2 text-sm text-[var(--fg-primary)] transition-colors hover:bg-[var(--bg-hover)]",
        isCollapsed ? "justify-center" : "",
        FOCUS_RING_CLASS,
      ].join(" ")}
    >
      <SquarePen className="h-4 w-4 shrink-0" aria-hidden="true" />
      {!isCollapsed && (
        <>
          <span className="flex-1 text-left">New chat</span>
          <kbd className="font-mono text-[10px] text-[var(--fg-muted)]">⌘K</kbd>
        </>
      )}
    </button>
  );
}
