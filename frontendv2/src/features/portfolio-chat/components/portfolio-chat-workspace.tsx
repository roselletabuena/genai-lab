"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkles, Square } from "lucide-react";
import { WorkspaceShell } from "@/features/workspace-shell";
import { appendBlock, parseCareerBlock, type CareerBlock } from "../adaptive-blocks";
import { streamChat, type ChatError } from "../chat-client";
import { buildOutgoingHistory, type RuntimeChatMessage } from "../chat-store";
import { useChatStore } from "../hooks/use-chat-store";
import { CAREER_OVERVIEW_PROMPT, getLensById, type PersonaId } from "../lens-config";
import {
  createInitialLensState,
  resetCanvasToLensCards,
  selectLensFromSidebar,
  selectLensInline,
  type LensState,
} from "../lens-state";
import { PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS, type PortfolioProject } from "../portfolio-data";
import { AdaptiveBlockRegistry } from "./blocks/adaptive-block-registry";
import { CopyReplyButton } from "./copy-reply-button";
import { FollowUpChips } from "./follow-up-chips";
import { LensSelectionCanvas } from "./lens-selection-canvas";
import { LensSidebarSwitcher } from "./lens-sidebar-switcher";
import { NewChatButton } from "./new-chat-button";
import { LimitNotice } from "./limit-notice";
import { ProfileResumeView } from "./profile-resume-view";
import { ProjectsView } from "./projects-view";
import { RecentChatsList } from "./recent-chats-list";
import { SafeProse } from "./safe-prose";
import { SidebarViewNav, type WorkspaceView } from "./sidebar-view-nav";

export type PortfolioChatWorkspaceProps = Record<string, never>;

const MAX_MESSAGE_CHARS = 1000;

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]";

interface ActiveRequest {
  threadId: string;
  controller: AbortController;
  /** Set when the thread was deleted or cleared: the aborted turn must save nothing. */
  discarded: boolean;
}

export function PortfolioChatWorkspace() {
  const {
    threads,
    activeThreadId,
    saveCompletedTurn,
    selectThread,
    clearActiveThread,
    deleteThread,
    clearHistory,
  } = useChatStore();
  const [lensState, setLensState] = useState<LensState>(() => createInitialLensState());
  const { activeLens } = lensState;
  const [messages, setMessages] = useState<RuntimeChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [view, setView] = useState<WorkspaceView>("chat");
  // Follow-ups live only in React state; they are never written to the chat store.
  const [latestFollowUps, setLatestFollowUps] = useState<{
    threadId: string;
    prompts: string[];
  } | null>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  const counterRef = useRef(0);
  const threadCreatedAtRef = useRef<number | null>(null);
  const currentThreadIdRef = useRef<string | null>(null);
  const activeRequestRef = useRef<ActiveRequest | null>(null);
  const inFlightLockRef = useRef(false);

  const nextId = (prefix: string) => {
    counterRef.current += 1;
    return `${prefix}_${Date.now()}_${counterRef.current}`;
  };

  /** 'keep' saves the partial reply (Stop); 'discard' aborts and saves nothing (delete, clear). */
  const abortActiveStream = useCallback((mode: "keep" | "discard") => {
    const request = activeRequestRef.current;
    if (!request) {
      return;
    }
    if (mode === "discard") {
      request.discarded = true;
    }
    request.controller.abort();
  }, []);

  /** Aborts the stream and detaches it so it no longer touches the canvas. */
  const leaveActiveStream = useCallback(
    (mode: "keep" | "discard") => {
      abortActiveStream(mode);
      activeRequestRef.current = null;
      inFlightLockRef.current = false;
      setIsStreaming(false);
    },
    [abortActiveStream]
  );

  const resetToNewChat = useCallback(() => {
    currentThreadIdRef.current = null;
    threadCreatedAtRef.current = null;
    setMessages([]);
    setLatestFollowUps(null);
    clearActiveThread();
  }, [clearActiveThread]);

  const handleNewChat = useCallback(() => {
    setView("chat");
    leaveActiveStream("keep");
    resetToNewChat();
  }, [leaveActiveStream, resetToNewChat]);

  const handleDeleteThread = useCallback(
    (threadId: string) => {
      if (activeRequestRef.current?.threadId === threadId) {
        leaveActiveStream("discard");
      }
      deleteThread(threadId);
      if (currentThreadIdRef.current === threadId) {
        resetToNewChat();
      }
    },
    [deleteThread, leaveActiveStream, resetToNewChat]
  );

  const handleClearHistory = useCallback(() => {
    leaveActiveStream("discard");
    clearHistory();
    resetToNewChat();
  }, [clearHistory, leaveActiveStream, resetToNewChat]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        handleNewChat();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNewChat]);

  const handleSelectSavedThread = useCallback(
    (threadId: string, closeMobileDrawer: () => void) => {
      setView("chat");
      // Reopening the thread already on screen must not abort its in-flight reply.
      if (threadId === currentThreadIdRef.current) {
        closeMobileDrawer();
        return;
      }
      leaveActiveStream("keep");

      const restored = selectThread(threadId);
      if (!restored) {
        return;
      }

      setLatestFollowUps(null);
      currentThreadIdRef.current = restored.thread.id;
      threadCreatedAtRef.current = restored.thread.createdAt;
      setMessages(restored.messages);
      setLensState((prev) => selectLensFromSidebar(prev, restored.persona));
      closeMobileDrawer();
    },
    [leaveActiveStream, selectThread]
  );

  const handleSelectView = useCallback((nextView: WorkspaceView) => {
    setView(nextView);
    window.scrollTo({ top: 0 });
  }, []);

  const handleStopStreaming = useCallback(() => {
    abortActiveStream("keep");
  }, [abortActiveStream]);

  const handleSelectLensInline = useCallback((lens: PersonaId) => {
    setLensState((prev) => selectLensInline(prev, lens));
  }, []);

  const handleSelectLensFromSidebar = useCallback((lens: PersonaId) => {
    setLensState((prev) => selectLensFromSidebar(prev, lens));
  }, []);

  const handleChangeLens = useCallback(() => {
    setLensState((prev) => resetCanvasToLensCards(prev));
  }, []);

  const submitMessage = useCallback(
    async (rawText: string, persona: PersonaId, { newThread = false } = {}) => {
      const trimmed = rawText.trim();
      if (!trimmed || (inFlightLockRef.current && !newThread)) {
        return;
      }

      if (newThread) {
        // The stopped turn is no longer on screen, so it saves its partial reply to its own thread.
        leaveActiveStream("keep");
        currentThreadIdRef.current = null;
        threadCreatedAtRef.current = null;
        clearActiveThread();
      }

      inFlightLockRef.current = true;
      setLatestFollowUps(null);
      setIsStreaming(true);
      // A question asked from outside the composer must not wipe what is being typed.
      if (!newThread) {
        setDraft("");
        composerRef.current?.focus();
      }

      const now = Date.now();
      const priorMessages = newThread ? [] : messages;
      const continuedThreadId = newThread ? null : (activeThreadId ?? currentThreadIdRef.current);
      const threadId = continuedThreadId ?? nextId("thread");
      const createdAt = threadCreatedAtRef.current ?? now;
      currentThreadIdRef.current = threadId;
      threadCreatedAtRef.current = createdAt;

      const priorCompleted = buildOutgoingHistory(priorMessages);

      const userMsg: RuntimeChatMessage = {
        id: nextId("user"),
        role: "user",
        content: trimmed,
        createdAt: now,
        persona,
      };
      const assistantId = nextId("assistant");
      const assistantMsg: RuntimeChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: now + 1,
        persona,
        isStreaming: true,
      };

      const baseMessages = [...priorMessages, userMsg];
      setMessages([...baseMessages, assistantMsg]);

      const controller = new AbortController();
      const request: ActiveRequest = { threadId, controller, discarded: false };
      activeRequestRef.current = request;
      // Opening another thread clears the ref; this turn must then leave the canvas alone.
      const isOnScreen = () => activeRequestRef.current === request;
      let accumulated = "";
      let blocks: CareerBlock[] = [];

      const outcome: { error: ChatError | null } = { error: null };

      try {
        await streamChat(
          { message: trimmed, persona, history: priorCompleted },
          {
            onTextDelta: (delta) => {
              accumulated += delta;
              setMessages((prev) =>
                prev.map((item) =>
                  item.id === assistantId ? { ...item, content: accumulated } : item
                )
              );
            },
            onBlock: (raw) => {
              const block = parseCareerBlock(raw);
              if (!block) {
                return;
              }
              blocks = appendBlock(blocks, block);
              setMessages((prev) =>
                prev.map((item) => (item.id === assistantId ? { ...item, blocks } : item))
              );
            },
            onFollowUps: (prompts) => {
              if (isOnScreen()) {
                setLatestFollowUps({ threadId, prompts });
              }
            },
            onDone: () => undefined,
            onError: (error) => {
              outcome.error = error;
            },
          },
          controller.signal
        );

        if (controller.signal.aborted) {
          const stoppedAt = Date.now();
          const stoppedMessages: RuntimeChatMessage[] =
            accumulated.trim().length > 0
              ? [
                  ...baseMessages,
                  {
                    id: assistantId,
                    role: "assistant",
                    content: accumulated,
                    blocks,
                    createdAt: stoppedAt,
                    persona,
                    isStreaming: false,
                  },
                ]
              : baseMessages;

          if (isOnScreen()) {
            setMessages(stoppedMessages);
          }
          if (accumulated.trim().length > 0 && !request.discarded) {
            saveCompletedTurn({
              threadId,
              persona,
              createdAt,
              updatedAt: stoppedAt,
              messages: stoppedMessages,
              activate: isOnScreen(),
            });
          }
        } else if (outcome.error) {
          const failure = outcome.error;
          setLatestFollowUps(null);
          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantId ? { ...item, isStreaming: false, error: failure } : item
            )
          );
        } else {
          const finishedAt = Date.now();
          const completedAssistant: RuntimeChatMessage = {
            id: assistantId,
            role: "assistant",
            content: accumulated,
            blocks,
            createdAt: finishedAt,
            persona,
            isStreaming: false,
          };
          const completedMessages = [...baseMessages, completedAssistant];
          if (isOnScreen()) {
            setMessages(completedMessages);
          }

          if (accumulated.trim().length > 0 && !request.discarded) {
            saveCompletedTurn({
              threadId,
              persona,
              createdAt,
              updatedAt: finishedAt,
              messages: completedMessages,
              activate: isOnScreen(),
            });
          }
        }
      } finally {
        if (isOnScreen()) {
          activeRequestRef.current = null;
          inFlightLockRef.current = false;
          setIsStreaming(false);
        }
      }
    },
    [activeThreadId, clearActiveThread, leaveActiveStream, messages, saveCompletedTurn]
  );

  const handleAskAi = () => {
    handleSelectView("chat");
    void submitMessage(CAREER_OVERVIEW_PROMPT, activeLens, { newThread: true });
  };

  const handleWalkThrough = (project: PortfolioProject) => {
    handleSelectView("chat");
    void submitMessage(`Walk me through the architecture of ${project.name}`, activeLens, {
      newThread: true,
    });
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage(draft, activeLens);
  };

  const handleComposerKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
      return;
    }
    // Enter never inserts a newline; while a reply streams it is ignored and the draft stays.
    event.preventDefault();
    void submitMessage(draft, activeLens);
  };

  const handleSelectFollowUp = (prompt: string) => {
    void submitMessage(prompt.slice(0, MAX_MESSAGE_CHARS), activeLens);
  };

  const lastMessage = messages[messages.length - 1];
  const showFollowUps =
    latestFollowUps !== null &&
    !isStreaming &&
    lastMessage?.role === "assistant" &&
    !lastMessage.isStreaming &&
    !lastMessage.error;

  const activeThread = threads.find((item) => item.id === activeThreadId);
  const activeLensInfo = getLensById(activeLens);

  return (
    <WorkspaceShell
      headerContent={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="truncate text-[13.5px] font-medium text-zinc-900 dark:text-zinc-100">
            {view === "profile"
              ? "Profile & Resume"
              : view === "projects"
                ? "Projects"
                : (activeThread?.title ?? "New conversation")}
          </span>
          {view === "chat" && messages.length > 0 && (
            <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-2.5 py-1 text-[11.5px] text-zinc-700 dark:text-zinc-300">
              <Sparkles className="h-3 w-3 text-zinc-900 dark:text-zinc-100" aria-hidden="true" />
              <span>{activeLensInfo.sidebarLabel}</span>
            </div>
          )}
        </div>
      }
      sidebarContent={({ isCollapsed, closeMobileDrawer }) => (
        <>
          <SidebarViewNav
            activeView={view}
            isCollapsed={isCollapsed}
            onSelectView={(nextView) => {
              handleSelectView(nextView);
              closeMobileDrawer();
            }}
          />
          <NewChatButton
            isCollapsed={isCollapsed}
            onNewChat={() => {
              handleNewChat();
              closeMobileDrawer();
            }}
          />
          {!isCollapsed && (
            <RecentChatsList
              threads={threads}
              activeThreadId={activeThreadId}
              onSelectThread={(threadId) => handleSelectSavedThread(threadId, closeMobileDrawer)}
              onDeleteThread={handleDeleteThread}
              onClearHistory={handleClearHistory}
            />
          )}
        </>
      )}
      sidebarFooter={({ isCollapsed }) => (
        <LensSidebarSwitcher
          activeLens={activeLens}
          isCollapsed={isCollapsed}
          onSelectLens={handleSelectLensFromSidebar}
        />
      )}
    >
      {view === "profile" ? (
        <ProfileResumeView profile={PORTFOLIO_PROFILE} onAskAi={handleAskAi} />
      ) : view === "projects" ? (
        <ProjectsView projects={PORTFOLIO_PROJECTS} onWalkThrough={handleWalkThrough} />
      ) : (
        <div className="mx-auto flex h-full min-h-[calc(100vh-8rem)] w-full max-w-3xl flex-col justify-between gap-8">
          <div className="flex flex-1 flex-col justify-center">
            {messages.length === 0 ? (
              <LensSelectionCanvas
                activeLens={activeLens}
                canvasStep={lensState.canvasStep}
                isSubmitting={isStreaming}
                onSelectLens={handleSelectLensInline}
                onChangeLens={handleChangeLens}
                onSubmitPrompt={submitMessage}
              />
            ) : (
              <div data-testid="chat-messages" className="flex flex-col gap-4 py-2">
                {messages.map((msg) => (
                  <article
                    key={msg.id}
                    data-role={msg.role}
                    data-persona={msg.persona}
                    className={[
                      "rounded-lg border px-4 py-3 text-sm leading-6",
                      msg.role === "user"
                        ? "ml-auto max-w-[85%] border-[var(--border-subtle)] bg-[var(--bg-hover)] text-[var(--fg-primary)]"
                        : "mr-auto w-full sm:max-w-[92%] border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-primary)]",
                    ].join(" ")}
                  >
                    <p className="mb-1 font-mono text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                      {msg.role === "user"
                        ? "You"
                        : `Assistant · ${getLensById(msg.persona ?? activeLens).sidebarLabel}`}
                    </p>
                    {msg.error?.kind === "rate_limited" || msg.error?.kind === "daily_cap" ? (
                      <LimitNotice
                        kind={msg.error.kind}
                        onOpenProfile={() => handleSelectView("profile")}
                        onOpenProjects={() => handleSelectView("projects")}
                      />
                    ) : msg.error ? (
                      <p
                        role="alert"
                        data-testid="chat-turn-error"
                        className="text-sm text-[var(--fg-muted)]"
                      >
                        {msg.error.message}
                      </p>
                    ) : (
                      <SafeProse content={msg.content || (msg.isStreaming ? "Thinking…" : "")} />
                    )}
                    <AdaptiveBlockRegistry blocks={msg.blocks ?? []} />
                    {msg.role === "assistant" &&
                      !msg.isStreaming &&
                      !msg.error &&
                      msg.content.trim().length > 0 && <CopyReplyButton text={msg.content} />}
                  </article>
                ))}
                {showFollowUps && latestFollowUps && (
                  <FollowUpChips
                    prompts={latestFollowUps.prompts}
                    onSelect={handleSelectFollowUp}
                  />
                )}
              </div>
            )}
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="sticky bottom-4 mx-auto w-full max-w-[780px] rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181B] shadow-xs transition-colors focus-within:border-zinc-900 dark:focus-within:border-zinc-300"
          >
            <div className="flex items-end gap-2 p-2.5">
              <textarea
                ref={composerRef}
                rows={1}
                maxLength={MAX_MESSAGE_CHARS}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder="Ask about experience, projects, or system design…"
                aria-label="Message composer"
                data-testid="chat-composer-input"
                className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  aria-label="Stop generating"
                  data-testid="chat-composer-stop"
                  className={[
                    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-hover)] text-[var(--fg-primary)] transition-colors",
                    FOCUS_RING_CLASS,
                  ].join(" ")}
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={draft.trim().length === 0}
                  aria-label="Send message"
                  data-testid="chat-composer-send"
                  className={[
                    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-950 transition-colors",
                    "hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-30",
                    FOCUS_RING_CLASS,
                  ].join(" ")}
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </WorkspaceShell>
  );
}
