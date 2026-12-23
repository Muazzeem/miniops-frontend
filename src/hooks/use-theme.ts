import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const KEY = "miniops-theme";

/**
 * Runs in the document head before the first paint, so a saved dark theme never flashes light.
 * The "dark" class on <html> switches the colour tokens in styles.css.
 */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

const listeners = new Set<() => void>();

function apply(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  listeners.forEach((notify) => notify());
}

export function setTheme(theme: Theme) {
  apply(theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage is blocked: the theme lasts until the page reloads.
  }
}

/** Another tab changed the theme. */
const onStorage = (e: StorageEvent) => {
  if (e.key === KEY) apply(e.newValue === "dark" ? "dark" : "light");
};

function subscribe(notify: () => void) {
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

/** The current theme. Light until the person picks dark. */
export function useTheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "light",
  );
}
