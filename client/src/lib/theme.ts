export type Theme = "light" | "dark";

export function savedTheme(): Theme {
  try {
    return localStorage.getItem("hms-theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("hms-theme", theme);
  } catch {
    /* private window */
  }
}
