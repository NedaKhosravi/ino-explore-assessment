"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createStore, useStore } from "zustand";
import { isTheme, themeStorageKey, type Theme } from "./theme-init";

function createThemeStore() {
  return createStore(() => ({ theme: "light" as Theme, preference: undefined as Theme | undefined }));
}
const ThemeContext = createContext<ReturnType<typeof createThemeStore> | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Stable context identity keeps nonconsumers (feed, Query, prices) isolated.
  const [store] = useState(createThemeStore);
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    try {
      const saved = localStorage.getItem(themeStorageKey);
      store.setState({ preference: isTheme(saved) ? saved : undefined });
    } catch { /* Storage can be blocked; system preference still works. */ }
    const apply = () => {
      const theme = store.getState().preference ?? (media?.matches ? "dark" : "light");
      document.documentElement.classList.toggle("dark", theme === "dark");
      store.setState({ theme });
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== themeStorageKey && event.key !== null) return;
      store.setState({ preference: isTheme(event.newValue) ? event.newValue : undefined });
      apply();
    };
    apply();
    const onSystem = () => { if (!store.getState().preference) apply(); };
    media?.addEventListener("change", onSystem);
    window.addEventListener("storage", onStorage);
    return () => {
      media?.removeEventListener("change", onSystem);
      window.removeEventListener("storage", onStorage);
    };
  }, [store]);
  return <ThemeContext.Provider value={store}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const store = useContext(ThemeContext);
  if (!store) throw new Error("useTheme requires ThemeProvider");
  const theme = useStore(store, state => state.theme);
  const toggleTheme = () => {
    const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try { localStorage.setItem(themeStorageKey, next); } catch { /* Keep the in-memory choice. */ }
    store.setState({ theme: next, preference: next });
  };
  return { theme, toggleTheme };
}
