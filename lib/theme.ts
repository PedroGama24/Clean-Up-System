"use client";

// Light / dark / system theme (Estilo Virtus, 24/11/2026; same rules as the Virtus app). The choice is a per-viewer convenience kept in this
// browser; if storage is blocked the app simply follows the system.
import { useCallback, useEffect, useSyncExternalStore } from "react";

export type ThemeChoice = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "cleanup-theme";
const KEY = THEME_STORAGE_KEY;
const listeners = new Set<() => void>();

function readChoice(): ThemeChoice {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

function systemDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches === true;
}

export function resolvedTheme(choice: ThemeChoice): "light" | "dark" {
  return choice === "system" ? (systemDark() ? "dark" : "light") : choice;
}

/** Puts the .dark class and the native color-scheme on <html>. Safe to call before React. */
export function applyTheme(choice: ThemeChoice = readChoice()): void {
  if (typeof document === "undefined") return;
  const dark = resolvedTheme(choice) === "dark";
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

/**
 * Changes the theme with motion (24/11): the new theme spreads in a circle from `origin` (the
 * button that was clicked) using the View Transitions API. Without it, or with reduced motion,
 * colors cross-fade briefly instead of snapping.
 */
export function setThemeChoiceAnimated(choice: ThemeChoice, origin?: { x: number; y: number }): void {
  const doc = document as ViewTransitionDocument;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  if (resolvedTheme(choice) === resolvedTheme(current)) {
    setThemeChoice(choice);
    return;
  }
  if (!reduce && typeof doc.startViewTransition === "function") {
    const x = origin?.x ?? window.innerWidth - 40;
    const y = origin?.y ?? 32;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const root = document.documentElement;
    root.style.setProperty("--theme-x", `${x}px`);
    root.style.setProperty("--theme-y", `${y}px`);
    root.style.setProperty("--theme-r", `${radius}px`);
    root.classList.add("theme-switching");
    const transition = doc.startViewTransition(() => setThemeChoice(choice));
    void transition.ready.catch(() => {}).finally(() => {
      window.setTimeout(() => root.classList.remove("theme-switching"), 520);
    });
    return;
  }
  const root = document.documentElement;
  root.classList.add("theme-fading");
  setThemeChoice(choice);
  window.setTimeout(() => root.classList.remove("theme-fading"), 260);
}

export function setThemeChoice(choice: ThemeChoice): void {
  try {
    if (choice === "system") window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, choice);
  } catch {
    // storage blocked: the choice lasts until the page reloads
  }
  current = choice;
  applyTheme(choice);
  notify();
}

let current: ThemeChoice = typeof window === "undefined" ? "system" : readChoice();
// Snapshot = choice + what it resolves to, so an OS switch in "system" mode re-renders too.
let snapshot = `${current}|${resolvedTheme(current)}`;

function notify(): void {
  snapshot = `${current}|${resolvedTheme(current)}`;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTheme(): {
  choice: ThemeChoice;
  resolved: "light" | "dark";
  setChoice: (choice: ThemeChoice, origin?: { x: number; y: number }) => void;
} {
  const value = useSyncExternalStore(subscribe, () => snapshot, () => "system|light");
  const [choice, resolved] = value.split("|") as [ThemeChoice, "light" | "dark"];
  // Following the system: react when the operating system switches.
  useEffect(() => {
    if (choice !== "system" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      applyTheme("system");
      notify();
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [choice]);
  const setChoice = useCallback(
    (next: ThemeChoice, origin?: { x: number; y: number }) => setThemeChoiceAnimated(next, origin),
    [],
  );
  return { choice, resolved, setChoice };
}
