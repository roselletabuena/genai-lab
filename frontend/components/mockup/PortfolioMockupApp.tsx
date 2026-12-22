"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Menu, Sparkles } from "lucide-react";
import { INITIAL_CONVERSATIONS } from "@/lib/mockup/mockConversations";
import { PERSONA_CONFIGS } from "@/lib/mockup/mockPortfolioData";
import { resolveMockResponse } from "@/lib/mockup/mockResponses";
import type {
  ChatMessage,
  ConversationThread,
  MockupSettings,
  NavSection,
  PersonaId,
} from "@/lib/mockup/types";
import { ChatWorkspace } from "./ChatWorkspace";
import { PersonaOnboarding } from "./PersonaOnboarding";
import { PortfolioViews } from "./PortfolioViews";
import { Sidebar } from "./Sidebar";

const PERSONA_STORAGE_KEY = "roselle_portfolio_mockup_persona";

function formatNow(): string {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

const emptySubscribe = () => () => {};

function readSavedPersona(): PersonaId | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = sessionStorage.getItem(PERSONA_STORAGE_KEY);
    if (saved === "recruiter" || saved === "developer" || saved === "interviewer") {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function readInitialDark(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

export function PortfolioMockupApp() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [persona, setPersona] = useState<PersonaId | null>(readSavedPersona);
  const [isDark, setIsDark] = useState<boolean>(readInitialDark);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>("chat");
  const [conversations, setConversations] = useState<ConversationThread[]>(INITIAL_CONVERSATIONS);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  const [settings, setSettings] = useState<MockupSettings>({
    streamingSpeed: "normal",
    showSchemaInspector: false,
  });

  const streamTimerRef = useRef<number | null>(null);

  // Clean up any active streaming interval on unmount
  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== null) {
        window.clearInterval(streamTimerRef.current);
      }
    };
  }, []);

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

  const handleSelectPersona = useCallback((nextPersona: PersonaId) => {
    setPersona(nextPersona);
    try {
      sessionStorage.setItem(PERSONA_STORAGE_KEY, nextPersona);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleResetMockup = useCallback(() => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setIsStreaming(false);
    setConversations(INITIAL_CONVERSATIONS);
    setActiveThreadId(null);
    setActiveSection("chat");
    setPersona(null);
    try {
      sessionStorage.removeItem(PERSONA_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleNewChat = useCallback(() => {
    setActiveSection("chat");
    setActiveThreadId(null);
  }, []);

  const handleSelectThread = useCallback((threadId: string) => {
    setActiveSection("chat");
    setActiveThreadId(threadId);
  }, []);

  const handleRenameThread = useCallback((threadId: string, newTitle: string) => {
    setConversations((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, title: newTitle } : t))
    );
  }, []);

  const handleDeleteThread = useCallback(
    (threadId: string) => {
      setConversations((prev) => prev.filter((t) => t.id !== threadId));
      if (activeThreadId === threadId) {
        setActiveThreadId(null);
      }
    },
    [activeThreadId]
  );

  const handleSendMessage = useCallback(
    (prompt: string, forceNewThread = false) => {
      if (!persona || isStreaming) return;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: prompt,
        timestamp: formatNow(),
        personaContext: persona,
      };

      const assistantId = `assistant-${Date.now() + 1}`;
      const placeholderAssistant: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: formatNow(),
        personaContext: persona,
        isStreaming: true,
      };

      let targetThreadId = forceNewThread ? null : activeThreadId;

      if (!targetThreadId) {
        targetThreadId = `thread-${Date.now()}`;
        const shortTitle = prompt.length > 36 ? `${prompt.slice(0, 36).trim()}…` : prompt;
        const newThread: ConversationThread = {
          id: targetThreadId,
          title: shortTitle,
          updatedAt: "Just now",
          category: PERSONA_CONFIGS[persona].shortLabel,
          messages: [userMsg, placeholderAssistant],
        };
        setConversations((prev) => [newThread, ...prev]);
        setActiveThreadId(targetThreadId);
      } else {
        setConversations((prev) =>
          prev.map((t) =>
            t.id === targetThreadId
              ? {
                  ...t,
                  updatedAt: "Just now",
                  messages: [...t.messages, userMsg, placeholderAssistant],
                }
              : t
          )
        );
      }

      setActiveSection("chat");
      setIsStreaming(true);

      const response = resolveMockResponse(prompt, persona);
      const threadIdForClosure = targetThreadId;

      if (settings.streamingSpeed === "instant") {
        setConversations((prev) =>
          prev.map((t) =>
            t.id === threadIdForClosure
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.id === assistantId
                      ? {
                          ...m,
                          content: response.content,
                          blocks: response.blocks,
                          followUps: response.followUps,
                          isStreaming: false,
                        }
                      : m
                  ),
                }
              : t
          )
        );
        setIsStreaming(false);
        return;
      }

      const words = response.content.split(" ");
      let wordIndex = 0;
      const intervalMs = settings.streamingSpeed === "fast" ? 16 : 34;
      const wordsPerTick = settings.streamingSpeed === "fast" ? 3 : 2;

      // Brief simulated thinking delay before streaming tokens
      window.setTimeout(() => {
        streamTimerRef.current = window.setInterval(() => {
          wordIndex = Math.min(wordIndex + wordsPerTick, words.length);
          const partial = words.slice(0, wordIndex).join(" ");
          const done = wordIndex >= words.length;

          setConversations((prev) =>
            prev.map((t) =>
              t.id === threadIdForClosure
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === assistantId
                        ? {
                            ...m,
                            content: partial,
                            blocks: done ? response.blocks : undefined,
                            followUps: done ? response.followUps : undefined,
                            isStreaming: !done,
                          }
                        : m
                    ),
                  }
                : t
            )
          );

          if (done) {
            if (streamTimerRef.current !== null) {
              window.clearInterval(streamTimerRef.current);
              streamTimerRef.current = null;
            }
            setIsStreaming(false);
          }
        }, intervalMs);
      }, 360);
    },
    [activeThreadId, isStreaming, persona, settings.streamingSpeed]
  );

  const handleAskInChatFromView = useCallback(
    (prompt: string) => {
      handleSendMessage(prompt, true);
    },
    [handleSendMessage]
  );

  if (!isClient) {
    return <div className="min-h-screen w-full bg-[#FCFCFD] dark:bg-[#0C0E12]" />;
  }

  if (!persona) {
    return (
      <PersonaOnboarding
        onSelectPersona={handleSelectPersona}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  const activeThread = conversations.find((t) => t.id === activeThreadId) ?? null;
  const headerTitle =
    activeSection === "chat"
      ? activeThread
        ? activeThread.title
        : "New conversation"
      : activeSection === "ai-lab"
        ? "AI Lab"
        : activeSection === "insights"
          ? "Engineering Insights"
          : activeSection.charAt(0).toUpperCase() + activeSection.slice(1);

  return (
    <div className="min-h-screen h-screen w-full flex bg-[#FCFCFD] dark:bg-[#0C0E12] text-zinc-950 dark:text-zinc-50 overflow-hidden">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeSection={activeSection}
        onSelectSection={(sec) => setActiveSection(sec)}
        conversations={conversations}
        activeThreadId={activeThreadId}
        onSelectThread={handleSelectThread}
        onNewChat={handleNewChat}
        onRenameThread={handleRenameThread}
        onDeleteThread={handleDeleteThread}
        persona={persona}
        onChangePersona={handleSelectPersona}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        settings={settings}
        onUpdateSettings={(next) => setSettings((s) => ({ ...s, ...next }))}
        onResetMockup={handleResetMockup}
      />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col h-screen">
        {/* Quiet Context Top Bar */}
        <header className="h-[52px] shrink-0 px-4 sm:px-6 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-[#FCFCFD]/90 dark:bg-[#0C0E12]/90 backdrop-blur-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-1.5 -ml-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-[13.5px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {headerTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] px-2.5 py-1 text-[11.5px] text-zinc-600 dark:text-zinc-300">
              <Sparkles className="h-3 w-3 text-teal-700 dark:text-teal-400" />
              <span>{PERSONA_CONFIGS[persona].label}</span>
            </div>
          </div>
        </header>

        {/* Active View: Chat or Traditional Portfolio Section */}
        {activeSection === "chat" ? (
          <ChatWorkspace
            persona={persona}
            messages={activeThread?.messages ?? []}
            isStreaming={isStreaming}
            onSendMessage={handleSendMessage}
            settings={settings}
          />
        ) : (
          <PortfolioViews section={activeSection} onAskInChat={handleAskInChatFromView} />
        )}
      </div>
    </div>
  );
}
