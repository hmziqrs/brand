const key = "theme";

export type Theme = "light" | "dark" | "system";

/** Sets the theme, remembers it, and returns whether the page ended up dark. */
export function applyTheme(theme: Theme): boolean {
  const dark =
    theme === "system" ? window.matchMedia("(prefers-color-scheme: dark)").matches : theme === "dark";
  document.documentElement.classList.toggle("dark", dark);
  try {
    if (theme === "system") localStorage.removeItem(key);
    else localStorage.setItem(key, theme);
  } catch {
  }
  return dark;
}
