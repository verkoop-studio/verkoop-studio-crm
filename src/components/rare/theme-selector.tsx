// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
"use client";
// From Rare UI (https://rareui.com), Copyright (c) 2026 Swami Malode.
// MIT + Commons Clause + Attribution: see components/rare/LICENSE. Adapted to this dashboard's theme and icons.

import {
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from "react";
import { cn } from "@/lib/utils";

/** The colours a preview is drawn in: the dashboard's own surfaces, inks and accents for that theme. */
export type ThemePalette = {
  /** behind the sidebar */
  canvas: string;
  /** the page behind the cards */
  page: string;
  /** a card */
  panel: string;
  /** card edges and rules */
  line: string;
  /** headings and figures */
  ink: string;
  /** labels */
  soft: string;
  /** tracks, inactive rows */
  faint: string;
  /** the brand: the active row, the business mark, the highlighted block */
  accent: string;
  /** the chart line and sparkline */
  chart: string;
  /** a rise */
  good: string;
};

export type ThemeOption = {
  value: string;
  label: string;
  colors: ThemePalette;
};

export const DEFAULT_THEMES: ThemeOption[] = [
  {value: "light", label: "Light", colors: {canvas: "#efeff1", page: "#f7f7f8", panel: "#ffffff", line: "rgba(16,16,20,.09)", ink: "#161616", soft: "#9a9aa3", faint: "#e6e6ea", accent: "#4124fb", chart: "#4124fb", good: "#16a34a"}},
  {value: "dark", label: "Dark", colors: {canvas: "#171717", page: "#161616", panel: "#1c1c1c", line: "#2e2e2e", ink: "#f3f4f6", soft: "#7d7d85", faint: "#2a2a2a", accent: "#4124fb", chart: "#7c6bff", good: "#22c55e"}},
];

/* A small picture of this dashboard in the theme it picks: the sidebar with the business mark and the
   current page lit, the page title, four figure tiles (one with its sparkline), the trend chart with its
   average and the "Coming up" card's highlighted moment. Drawn in the dashboard's own colours, cropped
   at the right and bottom like a window seen through the tile. */
const SPARK = "M3 13 C5 9 6 12 8 10 S11 8 13 11 S16 7 18 9 S21 8 23 10";
const TREND = "M4 30 C8 20 11 22 14 27 S19 36 23 29 S28 14 32 19 S37 31 41 28 S46 22 50 24 S56 33 60 30 S65 12 69 16 S74 30 78 26 S84 20 88 22";

function Preview({ colors: c }: { colors: ThemePalette }) {
  const tile = (x: number, i: number) => (
    <g key={i} transform={`translate(${x} 22)`}>
      <rect width="25" height="17" rx="2.6" fill={c.panel} stroke={c.line} strokeWidth=".5" />
      <rect x="3" y="3.2" width="9" height="1.6" rx=".8" fill={c.soft} opacity=".7" />
      <rect x="3" y="7.2" width={i === 2 ? 8 : 12} height="3" rx="1" fill={i === 2 ? c.good : c.ink} />
      <rect x="3" y="12.4" width="6" height="2.2" rx="1.1" fill={c.good} opacity=".22" />
      {i === 0 && <path d={SPARK} transform="translate(0 -4) scale(1)" fill="none" stroke={c.chart} strokeWidth=".8" strokeLinecap="round" />}
    </g>
  );
  return (
    <svg aria-hidden data-slot="theme-selector-preview" className="absolute inset-0 size-full" viewBox="0 0 116 87" preserveAspectRatio="xMinYMin slice">
      <rect width="160" height="120" fill={c.canvas} />
      {/* sidebar: business mark and name, search, the page list with Overview lit */}
      <rect x="5" y="6" width="5.5" height="5.5" rx="1.4" fill={c.accent} opacity=".16" />
      <rect x="6.9" y="7.9" width="1.7" height="1.7" rx=".4" fill={c.accent} />
      <rect x="13" y="6.6" width="14" height="1.7" rx=".85" fill={c.ink} />
      <rect x="13" y="9.6" width="9" height="1.3" rx=".65" fill={c.soft} opacity=".7" />
      <rect x="4" y="15.5" width="30" height="5" rx="2.5" fill={c.panel} stroke={c.line} strokeWidth=".5" />
      <rect x="4" y="25" width="30" height="5" rx="1.6" fill={c.faint} />
      <rect x="6" y="26.8" width="1.4" height="1.4" rx=".4" fill={c.accent} />
      <rect x="9" y="26.9" width="12" height="1.3" rx=".65" fill={c.ink} />
      {[33, 39, 45, 54, 60, 66].map((y, i) => (
        <g key={y}><rect x="6" y={y} width="1.4" height="1.4" rx=".4" fill={c.soft} /><rect x="9" y={y + 0.05} width={[10, 9, 12, 8, 11, 7][i]} height="1.3" rx=".65" fill={c.soft} opacity=".75" /></g>
      ))}
      {/* the page */}
      <rect x="38" y="3" width="130" height="125" rx="4" fill={c.page} stroke={c.line} strokeWidth=".5" />
      <rect x="44" y="10" width="24" height="3.6" rx="1.2" fill={c.ink} />
      <rect x="128" y="9.4" width="13" height="4.8" rx="2.4" fill={c.panel} stroke={c.line} strokeWidth=".5" />
      <rect x="143" y="9.4" width="4.8" height="4.8" rx="2.4" fill={c.panel} stroke={c.line} strokeWidth=".5" />
      {[44, 72, 100, 128].map(tile)}
      {/* Performance over time: its figure, the line and the ruled average */}
      <g transform="translate(44 43)">
        <rect width="78" height="70" rx="2.8" fill={c.panel} stroke={c.line} strokeWidth=".5" />
        <rect x="4" y="4" width="22" height="2" rx="1" fill={c.ink} />
        <rect x="4" y="10" width="15" height="3.4" rx="1.1" fill={c.ink} />
        <line x1="4" x2="76" y1="31" y2="31" stroke={c.chart} strokeWidth=".4" strokeDasharray="1.2 1.2" opacity=".7" />
        <path d={TREND} transform="translate(0 4) scale(.84)" fill="none" stroke={c.chart} strokeWidth=".9" strokeLinecap="round" />
      </g>
      {/* Coming up: the next moment, highlighted */}
      <g transform="translate(125 43)">
        <rect width="40" height="70" rx="2.8" fill={c.panel} stroke={c.line} strokeWidth=".5" />
        <rect x="4" y="4" width="16" height="2" rx="1" fill={c.ink} />
        <rect x="4" y="10" width="40" height="11" rx="2.4" fill={c.accent} />
        <rect x="7" y="12.6" width="5.5" height="5.8" rx="1.2" fill="#fff" opacity=".22" />
        <rect x="15" y="13.4" width="14" height="1.6" rx=".8" fill="#fff" />
        <rect x="15" y="16.4" width="10" height="1.2" rx=".6" fill="#fff" opacity=".7" />
        {[26, 34].map((y) => <g key={y}><rect x="4" y={y} width="5" height="5" rx="1.2" fill="none" stroke={c.line} strokeWidth=".5" /><rect x="11" y={y + 1} width="14" height="1.4" rx=".7" fill={c.ink} opacity=".8" /><rect x="11" y={y + 3.2} width="9" height="1.1" rx=".55" fill={c.soft} opacity=".7" /></g>)}
      </g>
    </svg>
  );
}

const STEPS = new Map([
  ["ArrowRight", 1],
  ["ArrowDown", 1],
  ["ArrowLeft", -1],
  ["ArrowUp", -1],
]);

const ring =
  "pointer-events-none absolute -inset-[3.5px] rounded-[15.5px] border-[1.5px] sm:rounded-[19.5px] transition-opacity duration-150 motion-reduce:transition-none";

export type ThemeSelectorProps = Omit<
  ComponentProps<"div">,
  "defaultValue" | "onChange"
> & {
  themes?: ThemeOption[];
  value?: string | null;
  defaultValue?: string;
  onChange?: (value: string) => void;
  labels?: boolean;
  disabled?: boolean;
  itemClassName?: string;
};

export function ThemeSelector({
  themes = DEFAULT_THEMES,
  value,
  defaultValue,
  onChange,
  labels = true,
  disabled,
  className,
  itemClassName,
  ...props
}: ThemeSelectorProps) {
  const [uncontrolled, setUncontrolled] = useState(
    defaultValue ?? themes[0]?.value,
  );
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  // null keeps it controlled with nothing picked, like before the theme is known on the client
  const selected = value === undefined ? uncontrolled : value;
  const selectedIndex = themes.findIndex((theme) => theme.value === selected);

  const select = (next: string) => {
    if (next === selected) return;
    if (value === undefined) setUncontrolled(next);
    onChange?.(next);
  };

  const onKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const step = STEPS.get(event.key);
    let target: number;
    if (event.key === "Home") target = 0;
    else if (event.key === "End") target = themes.length - 1;
    else if (step) target = (index + step + themes.length) % themes.length;
    else return;
    event.preventDefault();
    items.current[target]?.focus();
    select(themes[target].value);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      aria-disabled={disabled || undefined}
      data-slot="theme-selector"
      {...props}
      className={cn(
        "flex min-w-0 gap-5",
        disabled && "pointer-events-none opacity-50",
        className,
      )}
    >
      {themes.map((theme, index) => {
        const active = theme.value === selected;

        return (
          <div
            key={theme.value}
            data-slot="theme-selector-option"
            className="flex min-w-0 flex-col items-center gap-3"
          >
            <button
              ref={(el) => {
                items.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={theme.label}
              // with no match, the first item stays reachable by tab
              tabIndex={(selectedIndex === -1 ? index === 0 : active) ? 0 : -1}
              disabled={disabled}
              data-slot="theme-selector-item"
              data-state={active ? "checked" : "unchecked"}
              onClick={() => select(theme.value)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                "group relative aspect-[4/3] w-40 max-w-full cursor-pointer outline-none",
                itemClassName,
              )}
            >
              <span className="@container absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl bg-[#F4F4F9] transition-colors duration-150 group-hover:bg-[#EDEDF3] motion-reduce:transition-none dark:bg-[#262626] dark:group-hover:bg-[#2C2C2C]">
                <Preview colors={theme.colors} />
              </span>
              <span
                className={cn(
                  ring,
                  "border-black/10 opacity-0 dark:border-white/15",
                  !active && "group-hover:opacity-100",
                )}
              />
              <span
                data-slot="theme-selector-ring"
                className={cn(
                  ring,
                  "border-black/35 dark:border-white/40",
                  active ? "opacity-100" : "opacity-0",
                )}
              />
              <span className="pointer-events-none absolute -inset-[7px] rounded-[19px] border-[1.5px] sm:rounded-[23px] border-[#FC4C01]/0 transition-colors group-focus-visible:border-[#FC4C01]/60" />
            </button>
            {labels && (
              <span
                aria-hidden
                data-slot="theme-selector-label"
                className={cn(
                  "text-xs font-medium transition-colors duration-150 motion-reduce:transition-none",
                  active ? "text-black dark:text-white" : "text-[#868593]",
                )}
              >
                {theme.label}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default ThemeSelector;
