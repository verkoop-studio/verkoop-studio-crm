import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { format, isToday, isYesterday, startOfDay, startOfWeek, subDays } from "date-fns";
import { Kpi, kpiCols, EmptyRow } from "@/components/kit/ui";
import { FilterPill, MenuItem, MenuLabel } from "@/components/kit/menu";
import { Users } from "@/components/kit/icons";
import { StackedBars, type StackPoint } from "@/components/bencho/stacked-bars";
import { ContextMeter } from "@/components/bencho/context-meter";
import { usePipelineLeads } from "@/hooks/use-pipeline-leads";
import { OwnerAvatar } from "@/components/sales-ui";
import {
  KIND_META,
  KIND_ORDER,
  KindTile,
  LeadLink,
  PageHead,
  RangePill,
  firstName,
  nameFrom,
  useActivities,
  useProfiles,
  type Activity,
  localDate,
  type Range, LoadFailed } from "@/components/insights/shared";

export const Route = createFileRoute("/_authenticated/activities")({
  head: () => ({ meta: [{ title: "Activities | Sales" }] }),
  component: Activities,
});

const VERB: Record<Activity["channel"], string> = {
  call: "called",
  email: "emailed",
  linkedin: "messaged on LinkedIn",
  meeting: "met",
  ads: "logged an inbound from",
  note: "added a note on",
};

function Activities() {
  const [range, setRange] = useState<Range>(30);
  const [person, setPerson] = useState<string>("all");
  const [kind, setKind] = useState<Activity["channel"] | "all">("all");
  const [shown, setShown] = useState(30);
  const { data: rows = [], isPending, isError, refetch } = useActivities(range * 2);
  const { data: profiles = [] } = useProfiles();
  const { data: leads = [] } = usePipelineLeads(true);
  const leadById = useMemo(() => new Map(leads.map((l) => [l.id, l])), [leads]);

  // The period starts at midnight, the same moment the chart's first bar starts, so every count on the page agrees.
  const weekly = range === 90;
  const since = weekly
    ? startOfWeek(subDays(new Date(), range), { weekStartsOn: 1 }).getTime()
    : startOfDay(subDays(new Date(), range - 1)).getTime();
  const fits = (a: Activity) => (person === "all" || a.user_id === person) && (kind === "all" || a.channel === kind);
  const current = rows.filter((a) => Date.parse(a.occurred_at) >= since && fits(a));
  const previous = rows.filter((a) => Date.parse(a.occurred_at) < since && fits(a));
  const countOf = (list: Activity[], k: Activity["channel"]) => list.filter((a) => a.channel === k).length;

  // Per day for a week or a month, per week for a quarter: about a dozen to thirty bars.
  const buckets: { key: string; label: string; start: number; end: number }[] = [];
  if (weekly) {
    let start = startOfWeek(subDays(new Date(), range), { weekStartsOn: 1 });
    while (start.getTime() <= Date.now()) {
      const end = start.getTime() + 7 * 86_400_000;
      buckets.push({ key: start.toISOString(), label: `Week of ${localDate(start, { day: "numeric", month: "short" })}`, start: start.getTime(), end });
      start = new Date(end);
    }
  } else {
    for (let i = range - 1; i >= 0; i -= 1) {
      const day = startOfDay(subDays(new Date(), i));
      buckets.push({ key: day.toISOString(), label: localDate(day, { weekday: "short", day: "numeric", month: "short" }), start: day.getTime(), end: day.getTime() + 86_400_000 });
    }
  }
  const points: StackPoint[] = buckets.map((b, i) => ({
    key: b.key,
    label: b.label,
    partial: i === buckets.length - 1,
    values: KIND_ORDER.map((k) => current.filter((a) => a.channel === k && Date.parse(a.occurred_at) >= b.start && Date.parse(a.occurred_at) < b.end).length),
  }));

  const feed = current.slice(0, shown);
  const days: { label: string; items: Activity[] }[] = [];
  for (const a of feed) {
    const at = new Date(a.occurred_at);
    const label = isToday(at) ? "Today" : isYesterday(at) ? "Yesterday" : localDate(at, { weekday: "long", day: "numeric", month: "long" });
    const last = days[days.length - 1];
    if (last?.label === label) last.items.push(a);
    else days.push({ label, items: [a] });
  }

  const people = profiles.filter((p) => rows.some((a) => a.user_id === p.id));

  if (isError && rows.length === 0) return <LoadFailed onRetry={() => void refetch()} />;

  return (
    <div className="c-page-stack">
      <PageHead
        title="Activities"
        sub={isPending ? "Reading the activity log…" : `${current.length} logged in the last ${range} days`}
        guide={<>Every call, email, message, meeting and note the team logged on a lead, newest first. Logging one sets the lead&rsquo;s last touch.</>}
      >
        <FilterPill label="Person" icon={<Users size={14} aria-hidden="true" />} value={person === "all" ? "Everyone" : (firstName(nameFrom(profiles, person)) ?? "Someone")}>
          {(close) => (
            <>
              <MenuItem selected={person === "all"} onSelect={() => (setPerson("all"), close())}>
                Everyone
              </MenuItem>
              {people.length > 0 && <MenuLabel>Team</MenuLabel>}
              {people.map((p) => (
                <MenuItem key={p.id} selected={person === p.id} icon={<OwnerAvatar id={p.id} name={p.full_name ?? p.email} size={20} />} onSelect={() => (setPerson(p.id), close())}>
                  <span translate="no">{p.full_name ?? p.email}</span>
                </MenuItem>
              ))}
            </>
          )}
        </FilterPill>
        <FilterPill label="Kind" value={kind === "all" ? "All" : KIND_META[kind].label}>
          {(close) => (
            <>
              <MenuItem selected={kind === "all"} onSelect={() => (setKind("all"), close())}>
                All kinds
              </MenuItem>
              {KIND_ORDER.map((k) => (
                <MenuItem key={k} selected={kind === k} icon={<KindTile kind={k} size={22} />} onSelect={() => (setKind(k), close())}>
                  {KIND_META[k].label}
                </MenuItem>
              ))}
            </>
          )}
        </FilterPill>
        <RangePill value={range} onChange={setRange} />
      </PageHead>

      <section className={kpiCols(4)}>
        <Kpi label="Logged" value={String(current.length)} vs={{ current: current.length, previous: previous.length, days: range }} />
        <Kpi label="Calls" value={String(countOf(current, "call"))} vs={{ current: countOf(current, "call"), previous: countOf(previous, "call"), days: range }} />
        <Kpi label="Emails" value={String(countOf(current, "email"))} vs={{ current: countOf(current, "email"), previous: countOf(previous, "email"), days: range }} />
        <Kpi label="Meetings" value={String(countOf(current, "meeting"))} vs={{ current: countOf(current, "meeting"), previous: countOf(previous, "meeting"), days: range }} />
      </section>

      <div className="ins-split">
        <StackedBars
          title={weekly ? "Activity per week" : "Activity per day"}
          unit="logged"
          caption={`last ${range} days`}
          points={points}
          series={KIND_ORDER.map((k) => ({ name: KIND_META[k].label, color: KIND_META[k].color }))}
          format={(n) => String(Math.round(n))}
        />
        <section className="c-card">
          <div className="c-card-head">
            <h2>By kind</h2>
          </div>
          {current.length ? (
            <ContextMeter
              label="Activity by kind"
              of="logged"
              format={(n) => String(Math.round(n))}
              parts={KIND_ORDER.map((k) => ({ id: k, name: KIND_META[k].label, value: countOf(current, k), color: KIND_META[k].color })).filter((p) => p.value > 0)}
            />
          ) : (
            <p className="c-empty-row">Nothing logged in this period.</p>
          )}
        </section>
      </div>

      <section className="c-card act-feed">
        <div className="c-card-head">
          <h2>Log</h2>
          <span className="vsp-nums">{`${current.length} items`}</span>
        </div>
        {!isPending && current.length === 0 && <EmptyRow head="Nothing logged yet" body="Open a lead and log a call, email or meeting. It lands here." />}
        {days.map((day) => (
          <div key={day.label} className="act-day">
            <h3>{day.label}</h3>
            <ul>
              {day.items.map((a) => {
                const lead = leadById.get(a.lead_id);
                const who = nameFrom(profiles, a.user_id);
                return (
                  <li key={a.id}>
                    <KindTile kind={a.channel} />
                    <span className="act-text">
                      <span className="act-line">
                        <strong translate="no">{firstName(who) ?? "Someone"}</strong> <span>{VERB[a.channel]}</span>{" "}
                        {lead ? (
                          <LeadLink lead={lead}>
                            <strong translate="no">{lead.company}</strong>
                          </LeadLink>
                        ) : (
                          "a removed lead"
                        )}
                        {a.direction === "inbound" && <span className="act-in">Inbound</span>}
                      </span>
                      {(a.subject || a.body) && <span className="act-body">{a.subject ? `${a.subject}. ` : ""}{a.body}</span>}
                    </span>
                    <time className="act-time vsp-nums" dateTime={a.occurred_at}>
                      {format(new Date(a.occurred_at), "HH:mm")}
                    </time>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {current.length > shown && (
          <button type="button" className="c-button quiet act-more" onClick={() => setShown(shown + 40)}>
            {`Show ${Math.min(40, current.length - shown)} more`}
          </button>
        )}
      </section>
    </div>
  );
}
