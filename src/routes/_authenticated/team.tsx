import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { subDays } from "date-fns";
import { Kpi, kpiCols, Score } from "@/components/kit/ui";
import { UserPlus, Trophy } from "@/components/kit/icons";
import { StackedBars, type StackPoint } from "@/components/bencho/stacked-bars";
import { ContextMeter } from "@/components/bencho/context-meter";
import { usePipelineLeads } from "@/hooks/use-pipeline-leads";
import { OPEN_STAGES, type Stage } from "@/lib/sales";
import { daysSince, euro } from "@/components/sales-ui";
import { Avatar } from "@/components/kit/avatar";
import {
  KIND_META,
  KIND_ORDER,
  PageHead,
  Person,
  RangePill,
  firstName,
  useActivities,
  useProfiles,
  type Range, LoadFailed } from "@/components/insights/shared";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => ({ meta: [{ title: "Team | Sales" }] }),
  component: Team,
});

function Team() {
  const [range, setRange] = useState<Range>(30);
  const { data: leads = [], isPending, isError, refetch } = usePipelineLeads();
  const { data: profiles = [] } = useProfiles();
  const { data: rows = [] } = useActivities(range);
  const since = subDays(new Date(), range).getTime();
  const now = Date.now();

  const open = leads.filter((l) => OPEN_STAGES.includes(l.stage as Stage));
  const wonIn = leads.filter((l) => l.stage === "won" && Date.parse(l.updated_at ?? l.created_at) >= since);
  const quiet = open.filter((l) => (daysSince(l.last_touch_at ?? l.created_at, now) ?? 0) >= 7);

  const people = profiles
    .map((p) => {
      const mine = open.filter((l) => l.owner_id === p.id);
      const logged = rows.filter((a) => a.user_id === p.id);
      const won = wonIn.filter((l) => l.owner_id === p.id);
      return {
        ...p,
        name: p.full_name ?? p.email ?? "Someone",
        open: mine.length,
        openValue: mine.reduce((s, l) => s + (l.value_estimate ?? 0), 0),
        logged: logged.length,
        kinds: KIND_ORDER.map((k) => logged.filter((a) => a.channel === k).length),
        won: won.length,
        wonValue: won.reduce((s, l) => s + (l.value_estimate ?? 0), 0),
        quiet: quiet.filter((l) => l.owner_id === p.id).length,
      };
    })
    .filter((p) => p.open || p.logged || p.won)
    .sort((a, b) => b.wonValue - a.wonValue || b.logged - a.logged);
  const bestLogged = Math.max(1, ...people.map((p) => p.logged));
  const leader = people[0];

  const points: StackPoint[] = people.map((p) => ({ key: p.id, label: p.name, values: p.kinds }));

  if (isError && leads.length === 0) return <LoadFailed onRetry={() => void refetch()} />;

  return (
    <div className="c-page-stack">
      <PageHead
        title="Team"
        sub={isPending ? "Reading the team…" : `${people.length} people working leads`}
        guide={
          <>
            Who works which leads and how much they logged. <strong>Won</strong> counts deals marked won in the period,
            at their estimated value. A lead is <strong>quiet</strong> after 7 days without a logged contact.
          </>
        }
      >
        <RangePill value={range} onChange={setRange} />
        <Link to="/settings" search={{ tab: "team" }} className="c-button">
          <UserPlus size={14} aria-hidden="true" />
          Invite someone
        </Link>
      </PageHead>

      <section className={kpiCols(4)}>
        <Kpi label="People" value={String(people.length)} hint={`${profiles.length} in the workspace`} />
        <Kpi label="Logged" tone="info" value={String(rows.length)} hint={`in ${range} days`} />
        <Kpi label="Won" tone="good" value={euro(wonIn.reduce((s, l) => s + (l.value_estimate ?? 0), 0))} hint={`${wonIn.length} deals in ${range} days`} />
        <Kpi label="Quiet leads" tone={quiet.length ? "bad" : "good"} value={String(quiet.length)} hint="7 days or more" />
      </section>

      {leader && leader.wonValue > 0 && (
        <section className="team-lead">
          <Avatar name={leader.name} size={40} ring />
          <span>
            <small>
              <Trophy size={12} aria-hidden="true" /> Leading this period
            </small>
            <strong translate="no">{leader.name}</strong>
          </span>
          <span className="team-lead-figs vsp-nums">
            <strong>{euro(leader.wonValue)}</strong>
            <small>{`won from ${leader.won} ${leader.won === 1 ? "deal" : "deals"}`}</small>
          </span>
        </section>
      )}

      <section className="c-card">
        <div className="c-card-head">
          <h2>Leaderboard</h2>
          <span>{`last ${range} days`}</span>
        </div>
        <div className="c-table-wrap">
          <table className="c-table ins-table team-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Person</th>
                <th className="num">Open leads</th>
                <th className="num">Open value</th>
                <th>Logged</th>
                <th className="num">Won</th>
                <th className="num">Quiet</th>
              </tr>
            </thead>
            <tbody>
              {people.map((p, i) => (
                <tr key={p.id}>
                  <td className="team-rank vsp-nums" data-top={i < 3 || undefined}>
                    {i + 1}
                  </td>
                  <td>
                    <Person id={p.id} name={p.name} size={26} />
                  </td>
                  <td className="num vsp-nums">{p.open}</td>
                  <td className="num vsp-nums">{euro(p.openValue)}</td>
                  <td>
                    <span className="team-logged">
                      <Score value={p.logged / bestLogged} best={1} label={`${p.logged} logged`} />
                      <span className="vsp-nums">{p.logged}</span>
                    </span>
                  </td>
                  <td className="num vsp-nums">
                    <strong>{euro(p.wonValue)}</strong>
                    <small className="team-sub">{p.won === 1 ? "1 deal" : `${p.won} deals`}</small>
                  </td>
                  <td className="num">
                    <span className={`c-chip ${p.quiet ? "red" : "green"}`}>{p.quiet}</span>
                  </td>
                </tr>
              ))}
              {people.length === 0 && (
                <tr>
                  <td colSpan={7} className="c-empty-row">
                    Nobody owns a lead yet. Assign owners on Leads.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="ins-split">
        <StackedBars
          title="Activity per person"
          unit="logged"
          caption={`last ${range} days`}
          points={points}
          series={KIND_ORDER.map((k) => ({ name: KIND_META[k].label, color: KIND_META[k].color }))}
          format={(n) => String(Math.round(n))}
        />
        <section className="c-card">
          <div className="c-card-head">
            <h2>Who holds the pipeline</h2>
          </div>
          {people.some((p) => p.openValue > 0) ? (
            <ContextMeter
              label="Open pipeline by owner"
              of="open pipeline"
              format={(n) => euro(n)}
              parts={people
                .filter((p) => p.openValue > 0)
                .map((p) => ({ id: p.id, name: firstName(p.name) ?? p.name, value: p.openValue, icon: <Avatar name={p.name} size={14} /> }))}
            />
          ) : (
            <p className="c-empty-row">No open lead has a value yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
