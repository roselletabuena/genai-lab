"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { WorkspaceShell } from "@/features/workspace-shell";
import { getLensById, type PersonaId } from "../lens-config";
import {
  createInitialLensState,
  resetCanvasToLensCards,
  selectLensFromSidebar,
  selectLensInline,
  type LensState,
} from "../lens-state";
import { LensSelectionCanvas } from "./lens-selection-canvas";
import { LensSidebarSwitcher } from "./lens-sidebar-switcher";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  persona: PersonaId;
}

export interface PortfolioChatWorkspaceProps {
  /** Override for tests or custom GL-69 streaming integrations. */
  apiUrl?: string;
}

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]";

async function streamChatReply(
  apiUrl: string,
  payload: { message: string; persona: PersonaId; history: { role: "user" | "assistant"; content: string }[] },
  onDelta: (delta: string) => void
): Promise<void> {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Chat request failed (${response.status})`);
  }

  if (!response.body) {
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      const line = frame.split("\n").find((entry) => entry.startsWith("data:"));
      if (!line) {
        continue;
      }
      const rawJson = line.slice(5).trim();
      if (!rawJson) {
        continue;
      }
      try {
        const event = JSON.parse(rawJson) as { type?: string; delta?: string; message?: string };
        if (event.type === "text_delta" && typeof event.delta === "string") {
          onDelta(event.delta);
        } else if (event.type === "error") {
          throw new Error(event.message ?? "Stream error");
        }
      } catch (err) {
        if (err instanceof SyntaxError) {
          continue;
        }
        throw err;
      }
    }
  }
}

export function PortfolioChatWorkspace({ apiUrl = "/api/chat" }: PortfolioChatWorkspaceProps) {
  const [lensState, setLensState] = useState<LensState>(() => createInitialLensState());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const messageIdRef = useRef(0);
  const submitLockRef = useRef(false);

  const nextId = (prefix: string) => {
    messageIdRef.current += 1;
    return `${prefix}-${messageIdRef.current}`;
  };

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
    async (rawText: string, persona: PersonaId) => {
      const message = rawText.trim();
      if (!message || submitLockRef.current) {
        return;
      }

      submitLockRef.current = true;
      setIsSubmitting(true);
      setDraft("");

      const history = messages.map(({ role, content }) => ({ role, content }));
      const userMessage: ChatMessage = { id: nextId("user"), role: "user", content: message, persona };
      const assistantId = nextId("assistant");
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        persona,
      };

      setMessages((prev) => [...prev, userMessage, assistantPlaceholder]);

      try {
        await streamChatReply(apiUrl, { message, persona, history }, (delta) => {
          setMessages((prev) =>
            prev.map((msg) => (msg.id === assistantId ? { ...msg, content: msg.content + delta } : msg))
          );
        });
      } catch (err) {
        const fallback =
          err instanceof Error
            ? `Unable to reach the chat service right now (${err.message}).`
            : "Unable to reach the chat service right now.";
        setMessages((prev) =>
          prev.map((msg) => (msg.id === assistantId ? { ...msg, content: fallback } : msg))
        );
      } finally {
        submitLockRef.current = false;
        setIsSubmitting(false);
      }
    },
    [apiUrl, messages]
  );

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage(draft, lensState.activeLens);
  };

  const activeLensInfo = getLensById(lensState.activeLens);

  return (
    <WorkspaceShell
      headerContent={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="truncate text-[13.5px] font-medium text-zinc-900 dark:text-zinc-100">
            New conversation
          </span>
          {messages.length > 0 && (
            <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-2.5 py-1 text-[11.5px] text-zinc-700 dark:text-zinc-300">
              <Sparkles className="h-3 w-3 text-zinc-900 dark:text-zinc-100" aria-hidden="true" />
              <span>{activeLensInfo.sidebarLabel}</span>
            </div>
          )}
        </div>
      }
      sidebarFooter={({ isCollapsed }) => (
        <LensSidebarSwitcher
          activeLens={lensState.activeLens}
          isCollapsed={isCollapsed}
          onSelectLens={handleSelectLensFromSidebar}
        />
      )}
    >
      <div className="mx-auto flex h-full min-h-[calc(100vh-8rem)] w-full max-w-3xl flex-col justify-between gap-8">
        <div className="flex flex-1 flex-col justify-center">
          {messages.length === 0 ? (
            <LensSelectionCanvas
              activeLens={lensState.activeLens}
              canvasStep={lensState.canvasStep}
              isSubmitting={isSubmitting}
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
                      : "mr-auto max-w-[92%] border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--fg-primary)]",
                  ].join(" ")}
                >
                  <p className="mb-1 font-mono text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                    {msg.role === "user" ? "You" : `Assistant · ${getLensById(msg.persona).sidebarLabel}`}
                  </p>
                  <p className="whitespace-pre-wrap">{msg.content || (isSubmitting ? "Thinking…" : "")}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="sticky bottom-4 mx-auto w-full max-w-[780px] rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181B] shadow-xs transition-colors focus-within:border-zinc-900 dark:focus-within:border-zinc-300"
        >
          <div className="flex items-center gap-2 p-2.5">
            <input
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask about experience, projects, or system design…"
              aria-label="Message composer"
              data-testid="chat-composer-input"
              className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-[14px] text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSubmitting || draft.trim().length === 0}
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
          </div>
        </form>
      </div>
    </WorkspaceShell>
  );
}
