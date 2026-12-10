/*
 * The small pieces the redesign canvas repeats on every screen: the channel
 * mark in the Via column and on a card, the stage chip, the owner avatar and
 * the way a figure, a last touch and an initial are written.
 *
 * Colour here is data — a channel, a stage, an owner — so none of it uses the
 * accent. The accent is chrome only.
 */
import type { CSSProperties, ReactNode } from "react";
import { Avatar as KitAvatar } from "@/components/kit/avatar";
import { PlatformMark } from "@/components/kit/brand";
import { Segmented as KitSegmented } from "@/components/kit/ui";
import { Flag, ShieldCheck, Target } from "@/components/kit/icons";
import { STAGE_META, type Stage } from "@/lib/sales";

/* ── Channels ─────────────────────────────────────────────────────────────── */

/** source value → label, path, ink. The paths are the canvas's own. */
export const CHANNEL_MARK: Record<string, { label: string; path: string; ink: string }> = {
  email: {
    label: "Email outreach",
    path: "M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zm0 1 10 6 10-6",
    ink: "#676d7e",
  },
  linkedin: {
    label: "LinkedIn",
    path: "M4 9h4v11H4zM6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4M11 20V9h4v1.6c.7-1 1.9-1.9 3.6-1.9 2.6 0 4.4 1.7 4.4 5V20h-4v-5.3c0-1.6-.7-2.6-2.1-2.6-1.2 0-1.9.8-2.2 1.6-.1.3-.1.7-.1 1.1V20z",
    ink: "#0a66c2",
  },
  ads: {
    label: "Ads and inbound",
    path: "m3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6",
    ink: "#254bfa",
  },
  referral: {
    label: "Referral",
    path: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M19 8v6M22 11h-6",
    ink: "#0d5745",
  },
  website: {
    label: "Website request",
    path: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",
    ink: "#676d7e",
  },
  csv: {
    label: "CSV import",
    path: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5",
    ink: "#879099",
  },
};

/** Channels that are a brand, and the name of their logo in the dashboard's mark set. */
const BRANDED: Record<string, string> = { linkedin: "LinkedIn" };

export function channelMark(source: string | null | undefined) {
  return CHANNEL_MARK[source ?? ""] ?? CHANNEL_MARK["csv"]!;
}

/** The Via cell: an icon only, with the channel name as its accessible name. */
export function ChannelIcon({ source, size = 15 }: { source: string | null; size?: number }) {
  const mark = channelMark(source);
  if (BRANDED[source ?? ""])
    return (
      <span role="img" aria-label={mark.label} className="ch-tile" style={{ width: size + 13, height: size + 13 }}>
        <PlatformMark name={BRANDED[source ?? ""]!} size={size} />
      </span>
    );
  return (
    <span title={mark.label} className="ch-tile" style={{ width: size + 13, height: size + 13 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={mark.ink}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        role="img"
        aria-label={mark.label}
      >
        <path d={mark.path} />
      </svg>
    </span>
  );
}

/** The same mark bare, as the prospect cards draw it. */
export function ChannelGlyph({ source, size = 13 }: { source: string | null; size?: number }) {
  const mark = channelMark(source);
  // A channel that is a real brand shows its own logo, the way the dashboard draws platforms.
  if (BRANDED[source ?? ""])
    return (
      <span role="img" aria-label={mark.label} className="inline-flex shrink-0">
        <PlatformMark name={BRANDED[source ?? ""]!} size={size} />
      </span>
    );
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={mark.ink}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label={mark.label}
      className="shrink-0"
    >
      <path d={mark.path} />
    </svg>
  );
}

/* ── Stages ───────────────────────────────────────────────────────────────── */

export type StageSkin = { bg: string; ink: string; dot: string };

/**
 * Stage colours. The database still calls the fifth step `proposal`; the
 * product has called it Closing since the canvas, and STAGE_META holds that
 * label. Only the skin lives here.
 */
export const STAGE_SKIN: Record<Stage, StageSkin> = {
  new: { bg: "var(--vsp-chip-quiet)", ink: "var(--vsp-text)", dot: "var(--vsp-stage-new)" },
  contacted: {
    bg: "var(--vsp-accent-tint)",
    ink: "var(--vsp-accent-ink)",
    dot: "var(--vsp-stage-contacted)",
  },
  engaged: {
    bg: "var(--vsp-accent-tint)",
    ink: "var(--vsp-accent-ink)",
    dot: "var(--vsp-stage-engaged)",
  },
  meeting: { bg: "var(--vsp-warn-bg)", ink: "var(--vsp-warn)", dot: "var(--vsp-stage-meeting)" },
  proposal: { bg: "var(--vsp-good-bg)", ink: "var(--vsp-good-ink)", dot: "var(--vsp-stage-closing)" },
  won: { bg: "var(--vsp-good-ink)", ink: "#ffffff", dot: "var(--vsp-good-bright)" },
  lost: { bg: "var(--vsp-bad-bg)", ink: "var(--vsp-bad-ink)", dot: "var(--vsp-bad)" },
};

export function stageSkin(stage: string): StageSkin {
  return STAGE_SKIN[stage as Stage] ?? STAGE_SKIN.new;
}

export function stageLabel(stage: string) {
  return STAGE_META[stage as Stage]?.short ?? stage;
}

/** Filled chip colours per stage, the dashboard's chip set: dark enough for white text. */
const STAGE_CHIP: Record<string, string> = {
  new: "grey",
  contacted: "blue",
  engaged: "violet",
  meeting: "amber",
  proposal: "teal",
  won: "green",
  lost: "red",
};

/** The stage tag the table, the sheet header and the cards all use: a filled chip, like the dashboard's. */
export function StageBadge({ stage }: { stage: string }) {
  return <span className={`c-chip stage-chip ${STAGE_CHIP[stage] ?? "grey"}`}>{stageLabel(stage)}</span>;
}

/* ── People ───────────────────────────────────────────────────────────────── */

const OWNER_SKINS: { bg: string; ink: string }[] = [
  { bg: "var(--vsp-chip)", ink: "var(--vsp-accent-ink)" },
  { bg: "var(--vsp-good-bg)", ink: "var(--vsp-good-ink)" },
  { bg: "var(--vsp-warn-bg)", ink: "var(--vsp-warn)" },
  { bg: "var(--vsp-accent-tint)", ink: "var(--vsp-accent-ink)" },
];

/** A stable skin per person, so the same face keeps the same colour. */
export function ownerSkin(id: string | null) {
  if (!id) return { bg: "var(--vsp-chip-quiet)", ink: "var(--vsp-caption)" };
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return OWNER_SKINS[hash % OWNER_SKINS.length]!;
}

/** Initials from a person's name, or the canvas's two dashes for nobody. */
/*
 * The first letters of the first two words, which is how the canvas writes
 * every pair of initials it draws: Tanguy De Brabandere is TD, not TB. Taking
 * the first and the *last* word is the usual shortcut, and it is wrong for
 * half the names in this country — anything carrying a De, Van, Van den or
 * Vander comes out keyed to the family name's tail instead of its start.
 */
/**
 * A refresh failed, but we still have the last good data on screen.
 *
 * Replacing a working dashboard with an error page because one background
 * refresh failed costs the reader everything they were looking at in exchange
 * for news they can do nothing about. The figures are a minute old instead of
 * current; say so, offer the retry, and leave the screen alone.
 */
export function RefreshFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-2 rounded-raised border border-warn-line bg-warn-bg px-[13px] py-2.5 text-[12px] text-warn"
    >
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
        className="shrink-0"
      >
        <path d="M12 9v4M12 17h.01" />
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      </svg>
      Could not refresh just now, so this is the last data that loaded.
      <button type="button" onClick={onRetry} className="font-semibold underline">
        Try again
      </button>
    </div>
  );
}

export function initialsOf(name: string | null | undefined, fallback = "--") {
  const cleaned = (name ?? "").trim();
  if (!cleaned) return fallback;
  const parts = cleaned.split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => [...part][0] ?? "")
      .join("")
      .toUpperCase() || fallback
  );
}

export function OwnerAvatar({
  id,
  name,
  size = 26,
}: {
  id: string | null;
  name: string | null;
  size?: number;
}) {
  if (!id)
    return (
      <span
        aria-hidden="true"
        title="Nobody yet"
        className="owner-none"
        style={{ width: size, height: size }}
      >
        {/* a person outline in a dashed ring: an empty seat, readable on light and dark menus */}
        <svg viewBox="0 0 24 24" width={Math.round(size * 0.5)} height={Math.round(size * 0.5)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      </span>
    );
  return (
    <span title={name ?? undefined} className="inline-flex shrink-0">
      <KitAvatar name={name ?? id} size={size} />
    </span>
  );
}

/** The square tile a company gets, in the table and on the documents page. */
export function CompanyTile({
  company,
  size = 28,
  skin,
}: {
  company: string;
  size?: number;
  skin?: StageSkin;
}) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-chip font-bold"
      style={{
        width: size,
        height: size,
        borderRadius: size >= 36 ? 11 : 8,
        background: skin?.bg ?? "var(--vsp-chip)",
        color: skin?.ink ?? "var(--vsp-text)",
        fontSize: Math.max(10, Math.round(size * 0.39)),
      }}
    >
      {initialsOf(company)}
    </span>
  );
}

/* ── Figures and dates ────────────────────────────────────────────────────── */

/** €24.000 — the canvas writes euros with a dot and no decimals. */
export function euro(value: number) {
  // Grouped by hand, so the separator is the dot the canvas uses and never an
  // ICU-dependent space.
  const rounded = Math.round(value);
  const digits = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${rounded < 0 ? "-" : ""}\u20ac${digits}`;
}

/** €18,14 — the two places the canvas does show cents. */
export function euroCents(value: number) {
  return `€${value.toFixed(2).replace(".", ",")}`;
}

export const STALE_DAYS = 7;

export function daysSince(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return null;
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return null;
  return Math.max(0, Math.floor((now - then) / 86_400_000));
}

/** Today / Yesterday / N days ago, and "Never" when nobody has been in touch. */
export function lastTouch(iso: string | null | undefined, now = Date.now()) {
  const days = daysSince(iso, now);
  if (days == null) return { text: "Never", days: null as number | null, stale: true };
  if (days === 0) return { text: "Today", days, stale: false };
  if (days === 1) return { text: "Yesterday", days, stale: false };
  return { text: `${days} days ago`, days, stale: days >= STALE_DAYS };
}

export function LastTouch({ at, now }: { at: string | null | undefined; now?: number }) {
  const touch = lastTouch(at, now);
  return (
    <span className="flex items-center gap-[7px]">
      {touch.stale && (
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full"
          style={{ background: "var(--vsp-bad)" }}
        />
      )}
      <span
        className="text-[13px]"
        style={{ color: touch.stale ? "var(--vsp-bad-ink)" : "var(--vsp-text)" }}
      >
        {touch.text}
      </span>
    </span>
  );
}

/* ── Layout bits every screen repeats ─────────────────────────────────────── */

/** A framed card: white on a 1px ring, so it holds its edge in both themes. */
export function Panel({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`vsp-card-frame ${className}`} style={style}>
      {children}
    </div>
  );
}

/** The head strip of a card: a title, and a quiet figure pushed right. */
export function PanelHead({
  title,
  aside,
  divider = true,
}: {
  title: ReactNode;
  aside?: ReactNode;
  divider?: boolean;
}) {
  return (
    <div
      className="vsp-card-head"
      style={divider ? undefined : { borderBottom: 0, background: "none" }}
    >
      <span className="vsp-card-title">{title}</span>
      {aside != null && <span className="vsp-card-aside">{aside}</span>}
    </div>
  );
}

/** A segmented switch: a pill track with a thumb that slides to the choice. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  // The dashboard's own control: a raised thumb that springs to the chosen option.
  return (
    <KitSegmented<T>
      label={label}
      value={value}
      onChange={onChange}
      options={options.map((option) => [option.value, option.label] as const)}
    />
  );
}

/* ── Marks for menus: a dot per stage, a badge per role, a flag per language ── */

export function StageDot({ stage, size = 10 }: { stage: string; size?: number }) {
  return <span className={`stage-dot ${STAGE_CHIP[stage] ?? "grey"}`} style={{ width: size, height: size }} aria-hidden="true" />;
}

const REP_MARK = { icon: <Target size={13} />, tone: "blue" };
const ROLE_MARK: Record<string, { icon: ReactNode; tone: string }> = {
  admin: { icon: <ShieldCheck size={13} />, tone: "violet" },
  team_leader: { icon: <Flag size={13} />, tone: "amber" },
  rep: { icon: <Target size={13} />, tone: "blue" },
};

export function RoleMark({ role }: { role: string }) {
  const mark = ROLE_MARK[role] ?? REP_MARK;
  return (
    <span className={`role-mark ${mark.tone}`} aria-hidden="true">
      {mark.icon}
    </span>
  );
}

export function LanguageFlag({ language, size = 18 }: { language: string; size?: number }) {
  const h = Math.round(size * 0.72);
  const flag =
    language === "fr" ? (
      <>
        <rect width="6" height="12" fill="#1f3fa8" />
        <rect x="6" width="6" height="12" fill="#fff" />
        <rect x="12" width="6" height="12" fill="#e0353f" />
      </>
    ) : language === "nl" ? (
      <>
        <rect width="18" height="4" fill="#c8202f" />
        <rect y="4" width="18" height="4" fill="#fff" />
        <rect y="8" width="18" height="4" fill="#21468b" />
      </>
    ) : (
      <>
        <rect width="18" height="12" fill="#1f3a8a" />
        <path d="M0 0 18 12M18 0 0 12" stroke="#fff" strokeWidth="2.4" />
        <path d="M0 0 18 12M18 0 0 12" stroke="#d6283a" strokeWidth=".9" />
        <path d="M9 0v12M0 6h18" stroke="#fff" strokeWidth="3.6" />
        <path d="M9 0v12M0 6h18" stroke="#d6283a" strokeWidth="2" />
      </>
    );
  return (
    <svg className="lang-flag" width={size} height={h} viewBox="0 0 18 12" aria-hidden="true">
      {flag}
    </svg>
  );
}
