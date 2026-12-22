export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "roselle-theme";

type StorageReader = Pick<Storage, "getItem">;
type StorageWriter = Pick<Storage, "setItem">;

function getDefaultStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function parseThemeMode(value: unknown): ThemeMode {
  return value === "dark" ? "dark" : "light";
}

export function readStoredTheme(storage?: StorageReader | null): ThemeMode {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return "light";
  }
  try {
    return parseThemeMode(target.getItem(THEME_STORAGE_KEY));
  } catch {
    return "light";
  }
}

export function writeStoredTheme(mode: ThemeMode, storage?: StorageWriter | null): void {
  const target = storage === undefined ? getDefaultStorage() : storage;
  if (!target) {
    return;
  }
  try {
    target.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors (e.g., privacy mode or quota exceeded).
  }
}

export function getThemeInitScript(): string {
  return `(function(){try{var t=window.localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="dark"){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){document.documentElement.classList.remove("dark");}})();`;
}
