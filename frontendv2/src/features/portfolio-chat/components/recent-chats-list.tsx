"use client";

import { Trash2, X } from "lucide-react";
import type { PersistedChatThread } from "../chat-store";

export interface RecentChatsListProps {
  threads: readonly PersistedChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onClearHistory: () => void;
}

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]";

export function RecentChatsList({
  threads,
  activeThreadId,
  onSelectThread,
  onDeleteThread,
  onClearHistory,
}: RecentChatsListProps) {
  return (
    <section
      aria-labelledby="recent-chats-heading"
      data-testid="recent-chats-section"
      className="flex flex-col gap-1.5"
    >
      <h2
        id="recent-chats-heading"
        className="px-2.5 text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)]"
      >
        Recent chats
      </h2>

      {threads.length === 0 ? (
        <p
          data-testid="recent-chats-empty"
          className="px-2.5 py-1.5 text-xs text-[var(--fg-muted)]"
        >
          No recent chats yet
        </p>
      ) : (
        <ul data-testid="recent-chats-list" className="flex flex-col gap-0.5">
          {threads.map((thread) => {
            const isActive = thread.id === activeThreadId;
            return (
              <li key={thread.id} className="group relative">
                <button
                  type="button"
                  data-testid={`recent-chat-item-${thread.id}`}
                  aria-current={isActive ? "true" : undefined}
                  title={thread.title}
                  onClick={() => onSelectThread(thread.id)}
                  className={[
                    "flex w-full items-center rounded-md py-2 pl-2.5 pr-8 text-left text-sm transition-colors",
                    isActive
                      ? "bg-[var(--bg-hover)] font-medium text-[var(--fg-primary)]"
                      : "text-[var(--fg-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]",
                    FOCUS_RING_CLASS,
                  ].join(" ")}
                >
                  <span className="truncate">{thread.title}</span>
                </button>
                <button
                  type="button"
                  data-testid={`recent-chat-delete-${thread.id}`}
                  aria-label="Delete saved chat"
                  onClick={() => onDeleteThread(thread.id)}
                  className={[
                    "absolute right-1 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--fg-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]",
                    FOCUS_RING_CLASS,
                  ].join(" ")}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {threads.length > 0 && (
        <button
          type="button"
          data-testid="clear-history"
          onClick={onClearHistory}
          className={[
            "mt-1 flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]",
            FOCUS_RING_CLASS,
          ].join(" ")}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Clear history
        </button>
      )}
    </section>
  );
}
