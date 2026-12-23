"use client";

import type { PersistedChatThread } from "../chat-store";

export interface RecentChatsListProps {
  threads: readonly PersistedChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
}

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]";

export function RecentChatsList({ threads, activeThreadId, onSelectThread }: RecentChatsListProps) {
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
              <li key={thread.id}>
                <button
                  type="button"
                  data-testid={`recent-chat-item-${thread.id}`}
                  aria-current={isActive ? "true" : undefined}
                  title={thread.title}
                  onClick={() => onSelectThread(thread.id)}
                  className={[
                    "flex w-full items-center rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                    isActive
                      ? "bg-[var(--bg-hover)] font-medium text-[var(--fg-primary)]"
                      : "text-[var(--fg-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]",
                    FOCUS_RING_CLASS,
                  ].join(" ")}
                >
                  <span className="truncate">{thread.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
