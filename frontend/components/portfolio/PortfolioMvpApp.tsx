"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Briefcase,
  Check,
  Code2,
  Compass,
  Copy,
  FolderKanban,
  GitBranch,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sparkles,
  Square,
  Sun,
  Terminal,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { AdaptiveBlockRegistry } from "@/components/mockup/adaptive/AdaptiveBlockRegistry";
import { ENGINEER_PROFILE, PERSONA_CONFIGS } from "@/lib/portfolio/data";
import type {
  MvpMessage,
  MvpNavSection,
  MvpPersonaId,
  MvpThread,
  PortfolioSseEvent,
} from "@/lib/portfolio/schema";
import { MvpViews } from "./MvpViews";

const STORAGE_PERSONA_KEY = "roselle_portfolio_mvp_persona_v1";
const STORAGE_THREADS_KEY = "roselle_portfolio_mvp_threads_v1";

const emptySubscribe = () => () => {};

function readStoredPersona(): MvpPersonaId | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = localStorage.getItem(STORAGE_PERSONA_KEY);
    if (saved === "recruiter" || saved === "developer" || saved === "client") {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function readStoredThreads(): MvpThread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed as MvpThread[];
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function readInitialDark(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function formatNow(): string {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function renderInlineFormatting(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-zinc-950 dark:text-zinc-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[12.5px] text-zinc-900 dark:text-zinc-100"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedProse({ content }: { content: string }) {
  const paragraphs = content.split(/\n\n+/);
  return (
    <div className="space-y-3 text-[14.5px] leading-[1.68] text-zinc-700 dark:text-zinc-300">
      {paragraphs.map((para, idx) => (
        <p key={idx}>{renderInlineFormatting(para)}</p>
      ))}
    </div>
  );
}

const PERSONA_PILLS: { id: MvpPersonaId; label: string; icon: typeof Briefcase }[] = [
  { id: "recruiter", label: "Recruiter", icon: Briefcase },
  { id: "developer", label: "Developer", icon: Code2 },
  { id: "client", label: "Client", icon: Compass },
];

export function PortfolioMvpApp() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [persona, setPersona] = useState<MvpPersonaId>(() => readStoredPersona() ?? "recruiter");
  const [onboardingStep, setOnboardingStep] = useState<"choose" | "prompts">("choose");
  const [threads, setThreads] = useState<MvpThread[]>(readStoredThreads);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<MvpNavSection>("chat");

  const [isDark, setIsDark] = useState<boolean>(readInitialDark);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Persist threads to localStorage whenever they settle (not mid-stream)
  useEffect(() => {
    if (!isClient || isStreaming) return;
    try {
      localStorage.setItem(STORAGE_THREADS_KEY, JSON.stringify(threads.slice(0, 20)));
    } catch {
      // ignore quota errors
    }
  }, [isClient, isStreaming, threads]);

  // Global Cmd/Ctrl + K shortcut to start a new chat
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setActiveSection("chat");
        setActiveThreadId(null);
        textareaRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Scroll to bottom when active messages change
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const activeMessages = activeThread?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, isStreaming]);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.theme = next ? "dark" : "light";
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleSelectPersona = useCallback((nextPersona: MvpPersonaId) => {
    setPersona(nextPersona);
    setOnboardingStep("prompts");
    try {
      localStorage.setItem(STORAGE_PERSONA_KEY, nextPersona);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleStopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setThreads((prev) =>
      prev.map((t) => ({
        ...t,
        messages: t.messages.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m)),
      }))
    );
  }, []);

  const handleDeleteThread = useCallback(
    (threadId: string) => {
      setThreads((prev) => prev.filter((t) => t.id !== threadId));
      if (activeThreadId === threadId) {
        setActiveThreadId(null);
      }
    },
    [activeThreadId]
  );

  const handleCopyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSendMessage = useCallback(
    async (prompt: string, forceNewThread = false) => {
      const trimmed = prompt.trim();
      if (!persona || !trimmed || isStreaming) return;

      const userMsg: MvpMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        timestamp: formatNow(),
        personaContext: persona,
      };

      const assistantId = `assistant-${Date.now() + 1}`;
      const assistantPlaceholder: MvpMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: formatNow(),
        personaContext: persona,
        blocks: [],
        isStreaming: true,
      };

      let targetThreadId = forceNewThread ? null : activeThreadId;
      const priorMessages =
        targetThreadId !== null
          ? (threads.find((t) => t.id === targetThreadId)?.messages ?? [])
          : [];

      if (!targetThreadId) {
        targetThreadId = `thread-${Date.now()}`;
        const shortTitle = trimmed.length > 36 ? `${trimmed.slice(0, 36).trim()}…` : trimmed;
        const newThread: MvpThread = {
          id: targetThreadId,
          title: shortTitle,
          updatedAt: "Just now",
          messages: [userMsg, assistantPlaceholder],
        };
        setThreads((prev) => [newThread, ...prev]);
        setActiveThreadId(targetThreadId);
      } else {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  updatedAt: "Just now",
                  messages: [...t.messages, userMsg, assistantPlaceholder],
                }
              : t
          )
        );
      }

      setActiveSection("chat");
      setIsStreaming(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await fetch("/api/portfolio-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            message: trimmed,
            persona,
            history: priorMessages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          }),
        });

        if (!res.ok || !res.body) {
          throw new Error(`Request failed (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n\n");
          buffer = lines.pop() ?? "";

          for (const frame of lines) {
            const dataLine = frame.split("\n").find((l) => l.startsWith("data: "));
            if (!dataLine) continue;

            const event = JSON.parse(dataLine.slice(6)) as PortfolioSseEvent;

            if (event.type === "text_delta") {
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === targetThreadId
                    ? {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === assistantId ? { ...m, content: m.content + event.delta } : m
                        ),
                      }
                    : t
                )
              );
            } else if (event.type === "ui_block") {
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === targetThreadId
                    ? {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === assistantId
                            ? { ...m, blocks: [...(m.blocks ?? []), event.block] }
                            : m
                        ),
                      }
                    : t
                )
              );
            } else if (event.type === "follow_ups") {
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === targetThreadId
                    ? {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === assistantId ? { ...m, followUps: event.prompts } : m
                        ),
                      }
                    : t
                )
              );
            } else if (event.type === "error") {
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === targetThreadId
                    ? {
                        ...t,
                        messages: t.messages.map((m) =>
                          m.id === assistantId
                            ? { ...m, error: event.message, isStreaming: false }
                            : m
                        ),
                      }
                    : t
                )
              );
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === assistantId
                        ? {
                            ...m,
                            error: "Unable to complete response. Please try again.",
                            isStreaming: false,
                          }
                        : m
                    ),
                  }
                : t
            )
          );
        }
      } finally {
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantId ? { ...m, isStreaming: false } : m
                  ),
                }
              : t
          )
        );
        abortControllerRef.current = null;
        setIsStreaming(false);
      }
    },
    [activeThreadId, isStreaming, persona, threads]
  );

  const handleSubmitInput = () => {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    void handleSendMessage(trimmed);
  };

  if (!isClient) {
    return <div className="min-h-screen w-full bg-white dark:bg-[#09090B]" />;
  }

  const personaConfig = PERSONA_CONFIGS[persona];

  const renderSidebarInner = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && sidebarCollapsed;
    return (
      <div className="flex h-full flex-col bg-[#FAFAFA] dark:bg-[#111113] border-r border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 select-none">
        {/* Brand Header */}
        <div
          className={`h-[52px] px-3 flex items-center border-b border-zinc-200/80 dark:border-zinc-800/80 shrink-0 ${
            isCompact ? "justify-center" : "justify-between"
          }`}
        >
          {!isCompact && (
            <button
              type="button"
              onClick={() => {
                setActiveSection("chat");
                setActiveThreadId(null);
                if (isMobileDrawer) setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 min-w-0"
            >
              <div className="h-6 w-6 rounded-md bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                <Terminal className="h-3.5 w-3.5" />
              </div>
              <span className="font-mono text-[13px] font-medium tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                {ENGINEER_PROFILE.brandHandle}
              </span>
            </button>
          )}
          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close sidebar"
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition-colors"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* New Chat */}
        <div className="p-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveSection("chat");
              setActiveThreadId(null);
              if (isMobileDrawer) setMobileMenuOpen(false);
            }}
            title="New Chat (Ctrl+K)"
            className={`w-full flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-2.5 py-2 text-[13px] font-medium text-zinc-900 dark:text-zinc-100 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors ${
              isCompact ? "justify-center px-0" : "justify-between"
            }`}
          >
            <span className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-zinc-900 dark:text-zinc-100 shrink-0" />
              {!isCompact && <span>New Chat</span>}
            </span>
            {!isCompact && (
              <kbd className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">⌘K</kbd>
            )}
          </button>
        </div>

        {/* Focused MVP Navigation */}
        <nav aria-label="Primary navigation" className="px-2 pb-2 space-y-0.5 shrink-0">
          {[
            { id: "profile" as const, label: "Profile & Resume", icon: User },
            { id: "projects" as const, label: "Projects", icon: FolderKanban },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  if (isMobileDrawer) setMobileMenuOpen(false);
                }}
                title={item.label}
                className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                  isCompact ? "justify-center px-0 py-2" : ""
                } ${
                  active
                    ? "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 font-medium"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/60 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCompact && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Persisted Conversation History */}
        {!isCompact ? (
          <div className="flex-1 min-h-0 flex flex-col border-t border-zinc-200/80 dark:border-zinc-800/80 pt-2">
            <div className="px-4 py-1 flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-500">
                Recent chats
              </span>
              {threads.length > 0 && (
                <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-600">
                  {threads.length}
                </span>
              )}
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
              {threads.length === 0 ? (
                <p className="px-2.5 py-2 text-[12px] text-zinc-400 dark:text-zinc-500">
                  Your conversations are saved locally in this browser.
                </p>
              ) : (
                threads.map((thread) => {
                  const isActive = activeSection === "chat" && activeThreadId === thread.id;
                  return (
                    <div
                      key={thread.id}
                      className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                        isActive
                          ? "bg-zinc-200/80 dark:bg-zinc-800/90 text-zinc-950 dark:text-zinc-50 font-medium"
                          : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/50 dark:hover:bg-zinc-800/50 hover:text-zinc-900 dark:hover:text-zinc-100"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSection("chat");
                          setActiveThreadId(thread.id);
                          if (isMobileDrawer) setMobileMenuOpen(false);
                        }}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left"
                      >
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                        <span className="truncate">{thread.title}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteThread(thread.id)}
                        aria-label={`Delete ${thread.title}`}
                        className="p-1 rounded opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-red-100 dark:hover:bg-red-950/60 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition-opacity"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Bottom Dock */}
        <div className="border-t border-zinc-200/80 dark:border-zinc-800/80 p-2.5 space-y-2.5 shrink-0">
          {!isCompact && (
            <div className="space-y-1">
              <div className="px-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-500">
                Lens
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 p-0.5">
                {PERSONA_PILLS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPersona(opt.id)}
                    className={`rounded-md py-1 text-[11.5px] font-medium transition-colors ${
                      persona === opt.id
                        ? "bg-white dark:bg-[#18181B] text-zinc-950 dark:text-zinc-50 shadow-xs"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div
            className={`flex items-center gap-2 ${isCompact ? "justify-center" : "justify-between"}`}
          >
            <button
              type="button"
              onClick={handleToggleTheme}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-2.5 py-1.5 text-[12px] text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors ${
                isCompact ? "w-9 h-9 p-0" : ""
              }`}
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {!isCompact && <span>{isDark ? "Light" : "Dark"}</span>}
            </button>

            {!isCompact && (
              <div className="flex items-center gap-1">
                <a
                  href={ENGINEER_PROFILE.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                </a>
                <a
                  href={ENGINEER_PROFILE.socials.email}
                  aria-label="Email"
                  className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen h-screen w-full flex bg-white dark:bg-[#09090B] text-zinc-950 dark:text-zinc-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ${
          sidebarCollapsed ? "w-[60px]" : "w-[264px]"
        }`}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-xl">
            {renderSidebarInner(true)}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col h-screen">
        <header className="h-[52px] shrink-0 px-4 sm:px-6 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-[#09090B]/90 backdrop-blur-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="md:hidden p-1.5 -ml-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-[13.5px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {activeSection === "chat"
                ? activeThread
                  ? activeThread.title
                  : "New conversation"
                : activeSection === "profile"
                  ? "Profile & Resume"
                  : "Projects & Architecture"}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(activeSection !== "chat" || activeMessages.length > 0) && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] px-2.5 py-1 text-[11.5px] text-zinc-700 dark:text-zinc-300 shrink-0">
                <Sparkles className="h-3 w-3 text-zinc-900 dark:text-zinc-100" />
                <span>{personaConfig.label}</span>
              </div>
            )}
          </div>
        </header>

        {activeSection === "chat" ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-4 sm:px-6">
              {activeMessages.length === 0 ? (
                <div className="max-w-[780px] mx-auto pt-10 sm:pt-14 pb-10">
                  <AnimatePresence mode="wait">
                    {onboardingStep === "choose" ? (
                      <motion.div
                        key="step-choose"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-7"
                      >
                        <div className="space-y-2.5 max-w-2xl">
                          <p className="text-[12.5px] font-mono text-zinc-500 dark:text-zinc-400">
                            {ENGINEER_PROFILE.displayName} — {ENGINEER_PROFILE.roleTitle}
                          </p>
                          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                            Hello, welcome! How would you like to explore my portfolio?
                          </h1>
                          <p className="text-[14.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                            Pick a lens below to tailor the suggested questions and UI blocks—or
                            just start typing in the composer underneath.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                          {PERSONA_PILLS.map((opt) => {
                            const cfg = PERSONA_CONFIGS[opt.id];
                            const Icon = opt.icon;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => handleSelectPersona(opt.id)}
                                className="group text-left rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5 flex flex-col justify-between gap-4 hover:border-zinc-900 dark:hover:border-zinc-400 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/70 transition-all"
                              >
                                <div className="space-y-2.5">
                                  <div className="flex items-center justify-between">
                                    <div className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-700 dark:text-zinc-200 group-hover:text-zinc-950 dark:group-hover:text-white transition-colors">
                                      <Icon className="h-4 w-4" />
                                    </div>
                                    <ArrowRight className="h-4 w-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 group-hover:translate-x-0.5 transition-all" />
                                  </div>
                                  <div className="space-y-1">
                                    <h2 className="text-[15px] font-semibold text-zinc-950 dark:text-zinc-50">
                                      {cfg.label}
                                    </h2>
                                    <p className="text-[12.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                                      {cfg.description}
                                    </p>
                                  </div>
                                </div>
                                <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800 text-[11.5px] text-zinc-500 dark:text-zinc-400">
                                  {cfg.toneSummary}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="step-prompts"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="space-y-7"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => setOnboardingStep("choose")}
                              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-2.5 py-1 text-[12px] text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
                            >
                              <ArrowLeft className="h-3 w-3" />
                              Change lens
                            </button>
                            <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 text-[12px] font-medium text-zinc-900 dark:text-zinc-100">
                              <Sparkles className="h-3 w-3" />
                              <span>{personaConfig.label} lens</span>
                            </div>
                          </div>
                          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                            {personaConfig.welcomeHeadline}
                          </h1>
                          <p className="text-[14.5px] leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-2xl">
                            {personaConfig.welcomeSubtext}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {personaConfig.suggestedPrompts.map((item) => (
                            <button
                              key={item.prompt}
                              type="button"
                              onClick={() => void handleSendMessage(item.prompt)}
                              className="text-left rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4 hover:border-zinc-900 dark:hover:border-zinc-500 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/70 transition-all"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                                  {item.label}
                                </span>
                                <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                                  {item.tag}
                                </span>
                              </div>
                              <p className="text-[13px] text-zinc-600 dark:text-zinc-400 leading-snug">
                                {item.prompt}
                              </p>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="max-w-[780px] mx-auto py-8 space-y-8">
                  {activeMessages.map((msg) => {
                    if (msg.role === "user") {
                      return (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-[#18181B] px-4 py-3 text-[14.5px] leading-relaxed text-zinc-950 dark:text-zinc-50">
                            {msg.content}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={msg.id} className="flex items-start gap-3.5">
                        <div className="mt-0.5 h-7 w-7 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
                          <Terminal className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                              <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
                                {ENGINEER_PROFILE.brandHandle}
                              </span>
                              <span>{msg.timestamp}</span>
                            </div>
                            {!msg.isStreaming && msg.content && (
                              <button
                                type="button"
                                onClick={() => void handleCopyMessage(msg.id, msg.content)}
                                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
                              >
                                {copiedMsgId === msg.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-zinc-900 dark:text-zinc-100" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {msg.error ? (
                            <div className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 px-3.5 py-2.5 text-[13px] text-red-700 dark:text-red-300">
                              {msg.error}
                            </div>
                          ) : msg.content ? (
                            <FormattedProse content={msg.content} />
                          ) : (
                            <div className="flex items-center gap-1.5 py-2 text-[13px] text-zinc-500 dark:text-zinc-400">
                              <span className="h-1.5 w-1.5 rounded-full bg-zinc-900 dark:bg-zinc-200 animate-pulse" />
                              <span className="h-1.5 w-1.5 rounded-full bg-zinc-900 dark:bg-zinc-200 animate-pulse [animation-delay:150ms]" />
                              <span className="h-1.5 w-1.5 rounded-full bg-zinc-900 dark:bg-zinc-200 animate-pulse [animation-delay:300ms]" />
                            </div>
                          )}

                          {msg.blocks && msg.blocks.length > 0 && (
                            <AdaptiveBlockRegistry blocks={msg.blocks} />
                          )}

                          {!msg.isStreaming && msg.followUps && msg.followUps.length > 0 && (
                            <div className="pt-2 flex flex-wrap gap-2">
                              {msg.followUps.map((followUp) => (
                                <button
                                  key={followUp}
                                  type="button"
                                  disabled={isStreaming}
                                  onClick={() => void handleSendMessage(followUp)}
                                  className="rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-3 py-1.5 text-[12px] text-zinc-700 dark:text-zinc-300 hover:border-zinc-900 dark:hover:border-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors disabled:opacity-50"
                                >
                                  {followUp}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>

            {/* Bottom Composer with Stop Support */}
            <div className="shrink-0 px-4 sm:px-6 pb-4 pt-2 bg-gradient-to-t from-white via-white to-transparent dark:from-[#09090B] dark:via-[#09090B]">
              <div className="max-w-[780px] mx-auto">
                <div className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#18181B] shadow-xs focus-within:border-zinc-900 dark:focus-within:border-zinc-300 transition-colors">
                  <div className="flex items-end gap-2 p-2.5">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={input}
                      onChange={(e) => {
                        setInput(e.target.value);
                        e.target.style.height = "auto";
                        e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSubmitInput();
                        }
                      }}
                      placeholder={`Ask about experience, projects, or system design…`}
                      className="flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none max-h-[140px]"
                    />
                    {isStreaming ? (
                      <button
                        type="button"
                        onClick={handleStopStreaming}
                        aria-label="Stop generating"
                        className="h-8 w-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center hover:opacity-90 transition-opacity shrink-0"
                      >
                        <Square className="h-3.5 w-3.5 fill-current" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSubmitInput}
                        disabled={!input.trim()}
                        aria-label="Send message"
                        className="h-8 w-8 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-950 flex items-center justify-center hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <MvpViews
            section={activeSection}
            onAskInChat={(prompt) => void handleSendMessage(prompt, true)}
          />
        )}
      </div>
    </div>
  );
}
