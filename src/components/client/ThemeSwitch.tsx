"use client";
import { useEffect, useState } from "react";

export type Theme = "dark" | "light";
export const THEME_KEY = "atlas.theme";
const META_COLOR: Record<Theme, string> = { dark: "#0b1c2b", light: "#0f2a40" };

/** Runs in <head> before first paint: dark is the default, a saved manual choice wins. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLOR[theme]);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
}

export function ThemeSwitch({ toLight, toDark }: { toLight: string; toDark: string }) {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
  }, []);
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? toLight : toDark;
  return (
    <button
      type="button"
      className="btn !min-h-9 border-white/30 bg-white/10 !px-2.5 text-white hover:bg-white/20 hover:text-white"
      aria-label={label}
      title={label}
      data-testid="theme-switch"
      data-theme-current={theme}
      onClick={() => {
        applyTheme(next);
        setTheme(next);
      }}
    >
      <span aria-hidden className="text-base leading-none">{theme === "dark" ? "☀" : "☾"}</span>
    </button>
  );
}
