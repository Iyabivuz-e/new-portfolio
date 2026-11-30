"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";

type ThemeContextValue = {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  theme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const resolveTheme = (preference: ThemePreference): ResolvedTheme => preference === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : preference;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("dark");

  useEffect(() => {
    const saved = localStorage.getItem("theme-preference") as ThemePreference | null;
    if (saved === "light" || saved === "dark" || saved === "system") setPreferenceState(saved);
  }, []);

  useEffect(() => {
    const apply = () => {
      const nextTheme = resolveTheme(preference);
      document.documentElement.classList.remove("light", "dark");
      document.documentElement.classList.add(nextTheme);
      setResolvedTheme(nextTheme);
    };
    apply();
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaQuery.addEventListener("change", apply);
    return () => mediaQuery.removeEventListener("change", apply);
  }, [preference]);

  const setPreference = (nextPreference: ThemePreference) => {
    localStorage.setItem("theme-preference", nextPreference);
    setPreferenceState(nextPreference);
    const nextTheme = resolveTheme(nextPreference);
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(nextTheme);
    setResolvedTheme(nextTheme);
  };

  const toggleTheme = () => setPreference(resolvedTheme === "dark" ? "light" : "dark");

  return <ThemeContext.Provider value={{ preference, resolvedTheme, theme: resolvedTheme, setPreference, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}
