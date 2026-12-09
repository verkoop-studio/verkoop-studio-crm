import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const KEY = "vsp-theme";

export function readTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset["theme"] === "dark" ? "dark" : "light";
}

/** Set the theme on <html> and keep the choice in this browser. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const swap = () => {
    root.dataset["theme"] = theme;
  };
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (doc.startViewTransition && !still) doc.startViewTransition(swap);
  else swap();
}

function Sun() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function Moon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
    </svg>
  );
}

/** Light and Dark as a two-way switch with a sliding thumb. */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => setTheme(readTheme()), []);

  const choose = (next: Theme) => {
    if (next === theme) return;
    setTheme(next);
    applyTheme(next);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="vsp-seg vsp-seg-icons"
      style={{ ["--vsp-seg-n" as string]: 2, ["--vsp-seg-i" as string]: theme === "dark" ? 1 : 0 }}
    >
      <span className="vsp-seg-thumb" aria-hidden="true" />
      <button
        type="button"
        role="radio"
        aria-checked={theme === "light"}
        aria-label="Light"
        title="Light"
        onClick={() => choose("light")}
      >
        <Sun />
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={theme === "dark"}
        aria-label="Dark"
        title="Dark"
        onClick={() => choose("dark")}
      >
        <Moon />
      </button>
    </div>
  );
}
