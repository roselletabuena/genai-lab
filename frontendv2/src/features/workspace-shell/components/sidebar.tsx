"use client";

import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";

export interface WorkspaceSidebarRenderContext {
  isCollapsed: boolean;
  closeMobileDrawer: () => void;
}

export type WorkspaceSidebarSlot =
  React.ReactNode | ((context: WorkspaceSidebarRenderContext) => React.ReactNode);

export interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  sidebarContent?: WorkspaceSidebarSlot;
  sidebarFooter?: WorkspaceSidebarSlot;
}

const FOCUS_RING_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)]";

function resolveSidebarSlot(
  slot: WorkspaceSidebarSlot | undefined,
  context: WorkspaceSidebarRenderContext
): React.ReactNode {
  if (typeof slot === "function") {
    return slot(context);
  }
  return slot;
}

export function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileDrawerOpen,
  onCloseMobileDrawer,
  sidebarContent,
  sidebarFooter,
}: SidebarProps) {
  const collapseLabel = isCollapsed ? "Expand sidebar" : "Collapse sidebar";

  const desktopSlot = resolveSidebarSlot(sidebarContent, {
    isCollapsed,
    closeMobileDrawer: onCloseMobileDrawer,
  });

  const mobileSlot = resolveSidebarSlot(sidebarContent, {
    isCollapsed: false,
    closeMobileDrawer: onCloseMobileDrawer,
  });

  return (
    <>
      {/* Desktop persistent collapsible sidebar (≥768px) */}
      <aside
        data-testid="desktop-sidebar"
        data-state={isCollapsed ? "collapsed" : "expanded"}
        aria-label="Workspace navigation"
        className={[
          "hidden h-screen shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] md:sticky md:top-0 md:flex",
          "transition-[width] duration-200 ease-out motion-reduce:transition-none",
          isCollapsed ? "w-[60px]" : "w-[264px]",
        ].join(" ")}
      >
        <div
          className={[
            "flex h-14 shrink-0 items-center border-b border-[var(--border-subtle)]",
            isCollapsed ? "justify-center px-2" : "justify-between px-3",
          ].join(" ")}
        >
          {!isCollapsed && (
            <span className="truncate text-sm font-semibold tracking-tight text-[var(--fg-primary)]">
              roselle.dev
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapseLabel}
            aria-expanded={!isCollapsed}
            title={isCollapsed ? collapseLabel : undefined}
            className={[
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors",
              "hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]",
              FOCUS_RING_CLASS,
            ].join(" ")}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-3" aria-label="Primary">
          {typeof sidebarContent === "function"
            ? desktopSlot
            : !isCollapsed &&
              (desktopSlot ?? (
                <p className="px-2.5 text-sm text-[var(--fg-muted)]">Workspace ready</p>
              ))}
        </nav>

        <div
          className={[
            "flex shrink-0 flex-col gap-3 border-t border-[var(--border-subtle)] p-3",
            isCollapsed ? "items-center p-2" : "",
          ].join(" ")}
        >
          {typeof sidebarFooter === "function"
            ? sidebarFooter({ isCollapsed, closeMobileDrawer: onCloseMobileDrawer })
            : !isCollapsed && sidebarFooter}
          <ThemeToggle compact={isCollapsed} />
        </div>
      </aside>

      {/* Mobile slide-out drawer (<768px) */}
      {isMobileDrawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            data-testid="mobile-drawer-backdrop"
            aria-hidden="true"
            onClick={onCloseMobileDrawer}
            className="fixed inset-0 bg-black/40 transition-opacity duration-200 ease-out motion-reduce:transition-none"
          />

          <aside
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="relative z-50 flex h-full w-[264px] max-w-[85vw] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-transform duration-200 ease-out motion-reduce:transition-none"
          >
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-3">
              <span className="truncate text-sm font-semibold tracking-tight text-[var(--fg-primary)]">
                roselle.dev
              </span>
              <button
                type="button"
                onClick={onCloseMobileDrawer}
                aria-label="Close navigation menu"
                className={[
                  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors",
                  "hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)]",
                  FOCUS_RING_CLASS,
                ].join(" ")}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-3" aria-label="Mobile primary">
              {mobileSlot ?? (
                <p className="px-2.5 text-sm text-[var(--fg-muted)]">Workspace ready</p>
              )}
            </nav>

            <div className="flex shrink-0 flex-col gap-3 border-t border-[var(--border-subtle)] p-3">
              {resolveSidebarSlot(sidebarFooter, {
                isCollapsed: false,
                closeMobileDrawer: onCloseMobileDrawer,
              })}
              <ThemeToggle compact={false} />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
