"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Sidebar } from "./sidebar";
import { WorkspaceHeader } from "./workspace-header";

export interface WorkspaceShellProps {
  children: React.ReactNode;
  headerContent?: React.ReactNode;
  sidebarContent?: React.ReactNode | ((context: { isCollapsed: boolean }) => React.ReactNode);
  sidebarFooter?: React.ReactNode | ((context: { isCollapsed: boolean }) => React.ReactNode);
}

export function WorkspaceShell({
  children,
  headerContent,
  sidebarContent,
  sidebarFooter,
}: WorkspaceShellProps) {
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const toggleDesktopSidebar = useCallback(() => {
    setIsDesktopCollapsed((prev) => !prev);
  }, []);

  const openMobileDrawer = useCallback(() => {
    setIsMobileDrawerOpen(true);
  }, []);

  const closeMobileDrawer = useCallback((restoreFocus = false) => {
    setIsMobileDrawerOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        menuButtonRef.current?.focus();
      });
    }
  }, []);

  // Close mobile drawer when resizing up to desktop breakpoint (≥768px)
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsMobileDrawerOpen(false);
      }
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Escape key closes mobile drawer and restores focus to menu button
  useEffect(() => {
    if (!isMobileDrawerOpen) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileDrawer(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileDrawerOpen, closeMobileDrawer]);

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--bg-base)] text-[var(--fg-primary)]">
      <Sidebar
        isCollapsed={isDesktopCollapsed}
        onToggleCollapse={toggleDesktopSidebar}
        isMobileDrawerOpen={isMobileDrawerOpen}
        onCloseMobileDrawer={() => closeMobileDrawer(false)}
        sidebarContent={sidebarContent}
        sidebarFooter={sidebarFooter}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <WorkspaceHeader
          ref={menuButtonRef}
          isMobileDrawerOpen={isMobileDrawerOpen}
          onOpenMobileDrawer={openMobileDrawer}
          headerContent={headerContent}
        />

        <main className="min-w-0 flex-1 px-4 py-8 md:px-8">{children}</main>
      </div>
    </div>
  );
}
