"use client";

import { useCallback, useEffect, useState } from "react";
import { readStoredTheme, writeStoredTheme, type ThemeMode } from "@/lib/theme";

function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === "undefined") {
    return;
  }
  document.documentElement.classList.toggle("dark", mode === "dark");
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeMode>("light");

  useEffect(() => {
    const stored = readStoredTheme();
    applyThemeToDocument(stored);
    setThemeState(stored);
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    applyThemeToDocument(mode);
    writeStoredTheme(mode);
    setThemeState(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      applyThemeToDocument(next);
      writeStoredTheme(next);
      return next;
    });
  }, []);

  return { theme, setTheme, toggleTheme };
}
