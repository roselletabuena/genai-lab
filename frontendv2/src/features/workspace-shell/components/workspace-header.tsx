"use client";

import { forwardRef } from "react";
import { Menu } from "lucide-react";

export interface WorkspaceHeaderProps {
  isMobileDrawerOpen: boolean;
  onOpenMobileDrawer: () => void;
  headerContent?: React.ReactNode;
}

export const WorkspaceHeader = forwardRef<HTMLButtonElement, WorkspaceHeaderProps>(
  function WorkspaceHeader({ isMobileDrawerOpen, onOpenMobileDrawer, headerContent }, ref) {
    return (
      <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-base)] px-4">
        <button
          ref={ref}
          type="button"
          onClick={onOpenMobileDrawer}
          aria-label="Open navigation menu"
          aria-expanded={isMobileDrawerOpen}
          aria-controls="mobile-nav-drawer"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--fg-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)] md:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          {headerContent ?? (
            <span className="truncate text-sm font-medium tracking-tight text-[var(--fg-muted)]">
              roselle.dev
            </span>
          )}
        </div>
      </header>
    );
  }
);
