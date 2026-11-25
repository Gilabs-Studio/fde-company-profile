"use client";

import * as React from "react";

export type ThemeMode = "dark" | "light";

const STORAGE_KEY = "gilabs-theme";
const THEME_CHANGE_EVENT = "gilabs-theme-change";

function readTheme(): ThemeMode {
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme;
    if (attr === "light" || attr === "dark") {
      return attr;
    }
  }
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "light" || stored === "dark") {
        return stored;
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }
  return "dark";
}

function applyThemeToDocument(next: ThemeMode) {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = next;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", next);
    }
  }
}

export function useTheme() {
  const [theme, setThemeState] = React.useState<ThemeMode>("dark");

  React.useEffect(() => {
    const current = readTheme();
    setThemeState(current);
    applyThemeToDocument(current);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const synced: ThemeMode = e.newValue === "light" ? "light" : "dark";
        setThemeState(synced);
        applyThemeToDocument(synced);
      }
    };

    const handleCustomSync = () => {
      setThemeState(readTheme());
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(THEME_CHANGE_EVENT, handleCustomSync);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(THEME_CHANGE_EVENT, handleCustomSync);
    };
  }, []);

  const setTheme = React.useCallback((next: ThemeMode) => {
    setThemeState(next);
    applyThemeToDocument(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme(readTheme() === "light" ? "dark" : "light");
  }, [setTheme]);

  return { theme, setTheme, toggleTheme };
}
