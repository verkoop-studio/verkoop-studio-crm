import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { subDays } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Info } from "@/components/kit/info";
import { FilterPill, MenuItem } from "@/components/kit/menu";
import { Calendar, CircleAlert, RefreshCw } from "@/components/kit/icons";
import { OwnerAvatar, Segmented } from "@/components/sales-ui";
import type { Lead } from "@/hooks/use-pipeline-leads";

/*
 * What the insight pages (Coming up, Activities, Team, Forecast, Sources) share:
 * the same reads, the same page head and the same filters, so each page only
 * holds what is particular to it.
 */

export type Activity = Database["public"]["Tables"]["activities"]["Row"];
export type Profile = { id: string; full_name: string | null; email: string | null };

/** Everyone in the workspace. Same cache key as Leads, so it is read once. */
export function useProfiles() {
  return useQuery({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, full_name, email");
      if (error) throw error;
      return data as Profile[];
    },
    staleTime: 5 * 60_000,
  });
}

/** Activities logged in the last `days` days, twice that when a page compares with the period before. */
export function useActivities(days: number) {
  return useQuery({
    queryKey: ["activities", "recent", days],
    queryFn: async () => {
      const since = subDays(new Date(), days).toISOString();
      const rows: Activity[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase
          .from("activities")
          .select("*")
          .gte("occurred_at", since)
          .order("occurred_at", { ascending: false })
          .range(offset, offset + 999);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 1000) return rows;
      }
    },
    refetchInterval: 60_000,
    placeholderData: (previous) => previous,
  });
}

export const nameFrom = (profiles: Profile[], id: string | null) => {
  const person = profiles.find((p) => p.id === id);
  return person?.full_name ?? person?.email ?? null;
};
export const firstName = (name: string | null) => (name ? (name.split(/[\s@]/)[0] ?? name) : null);

/** A page's head: title with its guide behind an info button, a short line under it, tools on the right. */
export function PageHead({
  title,
  sub,
  guide,
  children,
}: {
  title: string;
  sub?: ReactNode;
  guide?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="c-page-head">
      <div>
        <h1 className="c-page-title ins-title">
          {title}
          {guide && <Info label={`About ${title}`}>{guide}</Info>}
        </h1>
        {sub && <p className="c-page-sub">{sub}</p>}
      </div>
      {children && <div className="c-page-tools">{children}</div>}
    </header>
  );
}

export type Who = "all" | "mine";
export function WhoSwitch({ value, onChange }: { value: Who; onChange: (next: Who) => void }) {
  return (
    <Segmented<Who>
      label="Whose leads"
      value={value}
      onChange={onChange}
      options={[
        { value: "all", label: "Everyone" },
        { value: "mine", label: "Mine" },
      ]}
    />
  );
}

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export function RangePill({ value, onChange }: { value: Range; onChange: (next: Range) => void }) {
  return (
    <FilterPill label="Period" icon={<Calendar size={14} aria-hidden="true" />} value={`Last ${value} days`} align="right">
      {(close) =>
        RANGES.map((days) => (
          <MenuItem
            key={days}
            selected={value === days}
            onSelect={() => {
              onChange(days);
              close();
            }}
          >
            {`Last ${days} days`}
          </MenuItem>
        ))
      }
    </FilterPill>
  );
}

/** A person in a table or list: their avatar and first name. */
export function Person({ id, name, size = 22 }: { id: string | null; name: string | null; size?: number }) {
  return (
    <span className="ins-person">
      <OwnerAvatar id={id} name={name} size={size} />
      {id ? <span translate="no">{firstName(name) ?? "Someone"}</span> : <span>Nobody yet</span>}
    </span>
  );
}

/** A lead's company as a link that opens its panel on Leads. */
export function LeadLink({ lead, children }: { lead: Pick<Lead, "id">; children: ReactNode }) {
  return (
    <Link to="/leads" search={{ lead: lead.id }} className="ins-lead">
      {children}
    </Link>
  );
}

/** Activity kinds: icon path and tile tone, shared by the feed, the chart and the lead history. */
export const KIND_META: Record<Activity["channel"], { label: string; path: string; tone: string; color: string }> = {
  call: {
    label: "Call",
    tone: "green",
    color: "#16a34a",
    path: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  },
  email: { label: "Email", tone: "blue", color: "#2563eb", path: "M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zm0 1 10 6 10-6" },
  linkedin: {
    label: "LinkedIn",
    tone: "brand",
    color: "#0a66c2",
    path: "M4 9h4v11H4zM6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4M11 20V9h4v1.6c.7-1 1.9-1.9 3.6-1.9 2.6 0 4.4 1.7 4.4 5V20h-4v-5.3c0-1.6-.7-2.6-2.1-2.6-1.2 0-1.9.8-2.2 1.6-.1.3-.1.7-.1 1.1V20z",
  },
  meeting: {
    label: "Meeting",
    tone: "amber",
    color: "#d97706",
    path: "M4 5.5h16a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1M3 10h18M8 3v4M16 3v4",
  },
  ads: { label: "Ads or inbound", tone: "violet", color: "#7c3aed", path: "m3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6" },
  note: { label: "Note", tone: "grey", color: "#71717a", path: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" },
};
export const KIND_ORDER: Activity["channel"][] = ["call", "email", "linkedin", "meeting", "ads", "note"];

export function KindTile({ kind, size = 32 }: { kind: Activity["channel"]; size?: number }) {
  const meta = KIND_META[kind];
  return (
    <span className="ins-kind" data-tone={meta.tone} style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d={meta.path} />
      </svg>
    </span>
  );
}

/** Midnight today, in local time. */
export function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
/** Whole days from today to an ISO date (negative when it is past). */
export function daysUntil(iso: string) {
  const day = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return Math.round((day.getTime() - today().getTime()) / 86_400_000);
}

/** A date in the reader's language (the language switch sets <html lang>). */
export function localDate(date: Date, options: Intl.DateTimeFormatOptions) {
  const lang = typeof document === "undefined" ? "en" : document.documentElement.lang || "en";
  return new Intl.DateTimeFormat(lang === "nl" ? "nl-BE" : lang === "fr" ? "fr-BE" : "en-GB", options).format(date);
}

/**
 * A page whose data did not arrive says so, instead of showing zeros that read as "all good".
 */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="c-card ins-failed">
      <span className="ins-failed-icon" aria-hidden="true">
        <CircleAlert size={20} />
      </span>
      <strong>This page could not load</strong>
      <span>Check your connection, then try again.</span>
      <button type="button" className="c-button primary" onClick={onRetry}>
        <RefreshCw size={14} aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}
