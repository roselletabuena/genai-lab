"use client";

import { useState } from "react";
import {
  BookOpen,
  Briefcase,
  Check,
  Code2,
  Cpu,
  FlaskConical,
  FolderKanban,
  GitBranch,
  Globe,
  Mail,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  Sun,
  Terminal,
  Trash2,
  User,
  X,
} from "lucide-react";
import { ENGINEER_PROFILE, PERSONA_CONFIGS } from "@/lib/mockup/mockPortfolioData";
import type { ConversationThread, MockupSettings, NavSection, PersonaId } from "@/lib/mockup/types";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  conversations: ConversationThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onNewChat: () => void;
  onRenameThread: (threadId: string, newTitle: string) => void;
  onDeleteThread: (threadId: string) => void;
  persona: PersonaId;
  onChangePersona: (persona: PersonaId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  settings: MockupSettings;
  onUpdateSettings: (next: Partial<MockupSettings>) => void;
  onResetMockup: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof MessageSquare }[] = [
  { id: "about", label: "About Me", icon: User },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "projects", label: "Projects", icon: FolderKanban },
  { id: "ai-lab", label: "AI Lab", icon: FlaskConical },
  { id: "insights", label: "Engineering Insights", icon: BookOpen },
  { id: "github", label: "GitHub", icon: GitBranch },
];

const PERSONA_OPTIONS: { id: PersonaId; label: string; icon: typeof Briefcase }[] = [
  { id: "recruiter", label: "Recruiter", icon: Briefcase },
  { id: "developer", label: "Developer", icon: Code2 },
  { id: "interviewer", label: "Interviewer", icon: Cpu },
];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  activeSection,
  onSelectSection,
  conversations,
  activeThreadId,
  onSelectThread,
  onNewChat,
  onRenameThread,
  onDeleteThread,
  persona,
  onChangePersona,
  isDark,
  onToggleTheme,
  settings,
  onUpdateSettings,
  onResetMockup,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const startRename = (thread: ConversationThread) => {
    setEditingId(thread.id);
    setDraftTitle(thread.title);
  };

  const commitRename = () => {
    if (editingId && draftTitle.trim()) {
      onRenameThread(editingId, draftTitle.trim());
    }
    setEditingId(null);
    setDraftTitle("");
  };

  const sidebarContent = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col bg-[#F4F5F7] dark:bg-[#11141B] border-r border-zinc-200/90 dark:border-zinc-800/90 text-zinc-800 dark:text-zinc-200 select-none">
        {/* Top Brand + Collapse */}
        <div
          className={`h-[52px] px-3 flex items-center border-b border-zinc-200/80 dark:border-zinc-800/80 shrink-0 ${
            isCompact ? "justify-center" : "justify-between"
          }`}
        >
          {!isCompact && (
            <button
              type="button"
              onClick={() => {
                onNewChat();
                if (isMobileDrawer) onCloseMobile();
              }}
              className="flex items-center gap-2 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md"
            >
              <div className="h-6 w-6 rounded-md bg-teal-700 dark:bg-teal-500 text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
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
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70 transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* New Chat Button */}
        <div className="p-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              if (isMobileDrawer) onCloseMobile();
            }}
            title="New Chat"
            className={`w-full flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-[#171B24] px-2.5 py-2 text-[13px] font-medium text-zinc-900 dark:text-zinc-100 hover:border-teal-600/60 dark:hover:border-teal-400/60 transition-colors ${
              isCompact ? "justify-center px-0" : "justify-between"
            }`}
          >
            <span className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
              {!isCompact && <span>New Chat</span>}
            </span>
          </button>
        </div>

        {/* Main Navigation */}
        <nav aria-label="Portfolio sections" className="px-2 pb-2 space-y-0.5 shrink-0">
          {!isCompact && (
            <div className="px-2.5 py-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-500">
              Portfolio
            </div>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  if (isMobileDrawer) onCloseMobile();
                }}
                title={item.label}
                className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                  isCompact ? "justify-center px-0 py-2" : ""
                } ${
                  active
                    ? "bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 font-medium"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800/60 hover:text-zinc-950 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Scrollable Conversation History */}
        {!isCompact ? (
          <div className="flex-1 min-h-0 flex flex-col border-t border-zinc-200/80 dark:border-zinc-800/80 pt-2">
            <div className="px-4 py-1 flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-500">
                Conversations
              </span>
              <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-600">
                {conversations.length}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
              {conversations.map((thread) => {
                const isActive = activeSection === "chat" && activeThreadId === thread.id;
                const isEditing = editingId === thread.id;

                if (isEditing) {
                  return (
                    <div
                      key={thread.id}
                      className="flex items-center gap-1 rounded-lg bg-white dark:bg-[#171B24] border border-teal-600 px-2 py-1"
                    >
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRename();
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        autoFocus
                        className="w-full bg-transparent text-[12.5px] text-zinc-900 dark:text-zinc-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={commitRename}
                        aria-label="Save title"
                        className="p-0.5 text-teal-700 dark:text-teal-400"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                }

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
                        onSelectThread(thread.id);
                        if (isMobileDrawer) onCloseMobile();
                      }}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                      <span className="truncate">{thread.title}</span>
                    </button>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={() => startRename(thread)}
                        aria-label={`Rename ${thread.title}`}
                        className="p-1 rounded hover:bg-zinc-300/60 dark:hover:bg-zinc-700/70 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteThread(thread.id)}
                        aria-label={`Delete ${thread.title}`}
                        className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-950/60 text-zinc-500 hover:text-red-600 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Bottom Dock: Persona Switcher + Theme + Settings + Profile */}
        <div className="border-t border-zinc-200/80 dark:border-zinc-800/80 p-2.5 space-y-2.5 shrink-0">
          {/* Switch Persona */}
          {!isCompact && (
            <div className="space-y-1">
              <div className="px-1 text-[11px] font-medium text-zinc-500 dark:text-zinc-500">
                Active persona
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900/90 p-0.5">
                {PERSONA_OPTIONS.map((opt) => {
                  const selected = persona === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangePersona(opt.id)}
                      className={`rounded-md py-1 text-[11px] font-medium transition-colors ${
                        selected
                          ? "bg-white dark:bg-[#1E2430] text-teal-800 dark:text-teal-300 shadow-xs"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Theme + Settings Row */}
          <div
            className={`flex items-center gap-1.5 ${isCompact ? "flex-col" : "justify-between"}`}
          >
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className={`flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#161A23] px-2.5 py-1.5 text-[12px] text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors ${
                isCompact ? "w-9 h-9 p-0" : "flex-1"
              }`}
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {!isCompact && <span>{isDark ? "Light" : "Dark"}</span>}
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Settings"
              className={`flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#161A23] px-2.5 py-1.5 text-[12px] text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors ${
                isCompact ? "w-9 h-9 p-0" : "flex-1"
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              {!isCompact && <span>Settings</span>}
            </button>
          </div>

          {/* Profile Summary & Social Links */}
          {!isCompact && (
            <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/70 flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {ENGINEER_PROFILE.displayName}
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {PERSONA_CONFIGS[persona].label} lens
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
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
                  href={ENGINEER_PROFILE.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Globe className="h-3.5 w-3.5" />
                </a>
                <a
                  href={ENGINEER_PROFILE.socials.email}
                  aria-label="Email"
                  className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        className={`hidden md:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ${
          collapsed ? "w-[60px]" : "w-[272px]"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-xl">
            {sidebarContent(true)}
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mockup-settings-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#141820] shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h3
                id="mockup-settings-title"
                className="text-[14px] font-semibold text-zinc-950 dark:text-zinc-50"
              >
                Workspace settings
              </h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-[13px]">
              {/* Streaming Speed */}
              <div className="space-y-2">
                <label className="font-medium text-zinc-900 dark:text-zinc-100 block">
                  Simulated streaming speed
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["normal", "fast", "instant"] as const).map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      onClick={() => onUpdateSettings({ streamingSpeed: speed })}
                      className={`rounded-lg border px-3 py-1.5 capitalize transition-colors ${
                        settings.streamingSpeed === speed
                          ? "border-teal-600 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 font-medium"
                          : "border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                      }`}
                    >
                      {speed}
                    </button>
                  ))}
                </div>
              </div>

              {/* Adaptive UI Schema Inspector */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                    Adaptive UI JSON inspector
                  </div>
                  <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Show an &ldquo;Inspect payload&rdquo; toggle beneath each structured UI block to
                    preview the future Bedrock contract.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showSchemaInspector}
                  onClick={() =>
                    onUpdateSettings({ showSchemaInspector: !settings.showSchemaInspector })
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors mt-0.5 ${
                    settings.showSchemaInspector
                      ? "bg-teal-600 dark:bg-teal-500"
                      : "bg-zinc-300 dark:bg-zinc-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white transform transition-transform mt-0.5 ${
                      settings.showSchemaInspector ? "translate-x-4.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>

              {/* Reset Onboarding & Threads */}
              <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium text-zinc-900 dark:text-zinc-100">
                    Reset prototype session
                  </div>
                  <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                    Return to persona onboarding and restore default sample threads.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    onResetMockup();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-[12px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
