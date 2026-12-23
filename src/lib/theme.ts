export type Theme = "light" | "dark";

/** Shared with the inline script in the document head, which applies it before first paint. */
const STORAGE_KEY = "theme";

/** Fired on the document when the theme changes, so canvases and toasts can follow. */
export const THEME_EVENT = "themechange";

export function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked. The choice then lasts for this page only.
  }
  document.dispatchEvent(new CustomEvent(THEME_EVENT));
}
