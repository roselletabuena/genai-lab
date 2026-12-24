"use client";

import { FolderGit2, MessageSquare, UserRound } from "lucide-react";

export type WorkspaceView = "chat" | "profile" | "projects";

export interface SidebarViewNavProps {
  activeView: WorkspaceView;
  isCollapsed?: boolean;
  onSelectView: (view: WorkspaceView) => void;
}

const VIEWS = [
  { id: "chat", label: "Chat", Icon: MessageSquare },
  { id: "profile", label: "Profile & Resume", Icon: UserRound },
  { id: "projects", label: "Projects", Icon: FolderGit2 },
] as const;

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]";

export function SidebarViewNav({
  activeView,
  isCollapsed = false,
  onSelectView,
}: SidebarViewNavProps) {
  return (
    <ul className={["flex flex-col gap-0.5", isCollapsed ? "items-center" : "mb-4"].join(" ")}>
      {VIEWS.map(({ id, label, Icon }) => {
        const isActive = activeView === id;
        return (
          <li key={id} className={isCollapsed ? undefined : "w-full"}>
            <button
              type="button"
              data-testid={`sidebar-nav-${id}`}
              aria-current={isActive ? "page" : undefined}
              aria-label={isCollapsed ? label : undefined}
              title={isCollapsed ? label : undefined}
              onClick={() => onSelectView(id)}
              className={[
                "flex items-center rounded-md text-sm transition-colors",
                isCollapsed ? "h-9 w-9 justify-center" : "w-full gap-2.5 px-2.5 py-2 text-left",
                isActive
                  ? "bg-[var(--bg-hover)] font-medium text-[var(--fg-primary)]"
                  : "text-[var(--fg-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]",
                FOCUS_RING_CLASS,
              ].join(" ")}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!isCollapsed && <span className="truncate">{label}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
