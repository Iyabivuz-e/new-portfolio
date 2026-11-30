"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "@/app/contexts/ThemeContext";

const options: { value: ThemePreference; label: string; icon: typeof Monitor }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export default function ThemeToggle() {
  const { preference, setPreference } = useTheme();
  return <div className="theme-switcher" aria-label="Color theme">{options.map(({ value, label, icon: Icon }) => <button key={value} type="button" className={preference === value ? "is-selected" : ""} onClick={() => setPreference(value)} aria-pressed={preference === value} title={`${label} theme`}><Icon aria-hidden="true" /><span className="sr-only">{label} theme</span></button>)}</div>;
}
