"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CHAT_STORE_VERSION,
  applyThreadUpsert,
  clearChatStore,
  readChatStore,
  removeThread,
  toPersistedThread,
  writeChatStore,
  type PersonaId,
  type PersistedChatMessage,
  type PersistedChatThread,
  type RuntimeChatMessage,
} from "../chat-store";

export interface SaveCompletedTurnParams {
  threadId: string;
  persona: PersonaId;
  createdAt: number;
  updatedAt: number;
  messages: readonly RuntimeChatMessage[];
  /** False when the visitor has since opened another thread: save without selecting it. */
  activate?: boolean;
}

export interface UseChatStoreResult {
  threads: readonly PersistedChatThread[];
  activeThreadId: string | null;
  isHydrated: boolean;
  saveCompletedTurn: (params: SaveCompletedTurnParams) => PersistedChatThread | null;
  selectThread: (threadId: string) => {
    thread: PersistedChatThread;
    messages: PersistedChatMessage[];
    persona: PersonaId;
  } | null;
  /** Leaves every saved thread unselected so the next turn starts a new one. */
  clearActiveThread: () => void;
  /** Removes one saved thread from state and storage. */
  deleteThread: (threadId: string) => void;
  /** Removes every saved thread from state and the chat store key. */
  clearHistory: () => void;
}

export function useChatStore(): UseChatStoreResult {
  // Clarification Q3: activeThreadId starts null on every page load/reload (fresh empty chat canvas)
  const [threads, setThreads] = useState<readonly PersistedChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate post-mount to avoid Next.js SSR / client hydration mismatches
  useEffect(() => {
    const stored = readChatStore();
    setThreads(stored.threads);
    setIsHydrated(true);
  }, []);

  const saveCompletedTurn = useCallback(
    (params: SaveCompletedTurnParams): PersistedChatThread | null => {
      const upsertInput = {
        id: params.threadId,
        persona: params.persona,
        createdAt: params.createdAt,
        updatedAt: params.updatedAt,
        messages: params.messages,
      };

      const preview = toPersistedThread(upsertInput);
      if (!preview) {
        return null;
      }

      setThreads((prev) => {
        const { threads: nextThreads } = applyThreadUpsert(prev, upsertInput);
        // Best-effort browser persistence; ignores SecurityError / QuotaExceededError (FR-006)
        writeChatStore({
          version: CHAT_STORE_VERSION,
          threads: nextThreads,
        });
        return nextThreads;
      });

      if (params.activate ?? true) {
        setActiveThreadId(params.threadId);
      }
      return preview;
    },
    []
  );

  const selectThread = useCallback(
    (threadId: string) => {
      const target = threads.find((item) => item.id === threadId);
      if (!target) {
        return null;
      }
      setActiveThreadId(target.id);
      return {
        thread: target,
        messages: target.messages,
        persona: target.persona,
      };
    },
    [threads]
  );

  const clearActiveThread = useCallback(() => setActiveThreadId(null), []);

  const deleteThread = useCallback((threadId: string) => {
    setThreads((prev) => {
      const nextThreads = removeThread(prev, threadId);
      writeChatStore({ version: CHAT_STORE_VERSION, threads: nextThreads });
      return nextThreads;
    });
    setActiveThreadId((prev) => (prev === threadId ? null : prev));
  }, []);

  const clearHistory = useCallback(() => {
    clearChatStore();
    setThreads([]);
    setActiveThreadId(null);
  }, []);

  return {
    threads,
    activeThreadId,
    isHydrated,
    saveCompletedTurn,
    selectThread,
    clearActiveThread,
    deleteThread,
    clearHistory,
  };
}
