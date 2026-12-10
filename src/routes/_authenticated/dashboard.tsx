import { createFileRoute, Link } from "@tanstack/react-router";
import { Kpi as DashKpi, kpiCols } from "@/components/kit/ui";
import { StackedBars, type StackPoint, type StackSeries } from "@/components/bencho/stacked-bars";
import { ContextMeter, type MeterPart } from "@/components/bencho/context-meter";
import { ArrowRight, RefreshCw } from "@/components/kit/icons";
import { SOURCES } from "@/lib/sales";
import { useState } from "react";
import { addWeeks, format, startOfWeek } from "date-fns";
import { usePipelineLeads, type Lead } from "@/hooks/use-pipeline-leads";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PIPELINE_STEPS, STAGE_META } from "@/lib/sales";
import { Panel, RefreshFailed, Segmented, daysSince, euro } from "@/components/sales-ui";
import { FirstRun } from "@/components/FirstRun";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard | Sales" }] }),
  component: Dashboard,
});

type Who = "all" | "mine";

/*
 * The dashboard the canvas draws: four figures in one panel, the weekly
 * inflow, where the open prospects are standing, and a dark panel that names
 * the three things worth doing today.
 *
 * The Everyone/Mine control at the top is not decoration. Every figure under
 * it — the four cells, the bars, the stage list and the three suggestions —
 * is computed from the same filtered set, so switching it changes the numbers
 * and not just which chip looks pressed.
 */
function Dashboard() {
  const [who, setWho] = useState<Who>("all");
  const { data: me } = useCurrentUser();
  const {
    data: allLeads = [],
    isPending,
    isError,
    refetch,
    isFetching,
    dataUpdatedAt,
  } = usePipelineLeads();

  const leads = who === "mine" && me ? allLeads.filter((l) => l.owner_id === me.id) : allLeads;

  if (isPending) {
    return (
      <div className="c-page-stack" role="status" aria-label="Loading dashboard">
        <span className="sk sk-title" />
        <div className="c-kpis cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="c-kpi sk-kpi">
              <span className="sk sk-line" />
              <span className="sk sk-figure" />
              <span className="sk sk-line short" />
            </div>
          ))}
        </div>
        <div className="c-grid two">
          <div className="c-card sk-chart">
            {[40, 64, 52, 80, 58, 72, 90, 36].map((h, i) => (
              <span key={i} className="sk sk-bar" style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />
            ))}
          </div>
          <div className="c-card sk-chart sk-rows">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="sk sk-line" style={{ animationDelay: `${i * 60}ms` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Only give the whole screen over to the error when there is nothing behind
  // it. With data already loaded, a failed refresh is a notice, not a page.
  if (isError && allLeads.length === 0) {
    return (
      <div role="alert" className="panel p-6 text-[13px]">
        Could not load data.{" "}
        <button type="button" className="font-semibold text-link" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  }

  // Nothing in the workspace at all: the first-run screen, not four empty cells.
  if (allLeads.length === 0) return <FirstRun />;

  const now = Date.now();
  const monday = startOfWeek(new Date(now), { weekStartsOn: 1 });
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = addWeeks(monday, i - 7);
    const end = addWeeks(start, 1);
    return {
      start,
      count: leads.filter((lead) => {
        const created = new Date(lead.created_at).getTime();
        return created >= start.getTime() && created < end.getTime() && created <= now;
      }).length,
    };
  });
  const thisWeek = weeks[7]?.count ?? 0;
  const lastWeek = weeks[6]?.count ?? 0;
  const peak = Math.max(1, ...weeks.map((w) => w.count));

  const open = leads.filter((l) => l.stage !== "won" && l.stage !== "lost");
  const won = leads.filter((l) => l.stage === "won");
  const closed = leads.filter((l) => l.stage === "won" || l.stage === "lost");
  const unvalued = open.filter((l) => l.value_estimate == null);
  const pipeline = open.reduce((sum, l) => sum + (l.value_estimate ?? 0), 0);
  const stale = open.filter((l) => isStale(l, now));

  const stages = PIPELINE_STEPS.map((step) => ({
    step,
    label: STAGE_META[step].short,
    count: open.filter((lead) => lead.stage === step).length,
    value: open.filter((lead) => lead.stage === step).reduce((sum, lead) => sum + (lead.value_estimate ?? 0), 0),
  }));
  const stagePeak = Math.max(1, ...stages.map((s) => s.count));

  const todos = [
    {
      key: "first-contact",
      title: "Make first contact",
      note: "5+ days in New, nobody reached out",
      count: open.filter(
        (l) => l.stage === "new" && !l.last_touch_at && (daysSince(l.created_at, now) ?? 0) >= 5,
      ).length,
      search: { stage: "new" as const },
      icon: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
    },
    {
      key: "no-value",
      title: "Add an estimated value",
      note: "open prospects with no amount",
      count: unvalued.length,
      search: { valued: "no" as const },
      icon: "M12 2v20M17 6.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 2.8 5 3.5 5 1.6 5 3.5-2.2 3-5 3-5-1.1-5-3",
    },
    {
      key: "closing-quiet",
      title: "Follow up on the proposal",
      note: "in Closing, quiet for a week",
      count: open.filter((l) => l.stage === "proposal" && isStale(l, now)).length,
      search: { stage: "proposal" as const },
      icon: "M3 3v18h18M7 14l4-4 3 3 5-6",
    },
  ];

  const refreshedMinutes = Math.max(0, Math.round((now - dataUpdatedAt) / 60_000));

  // Weekly inflow, stacked by the channel each lead came in through.
  const channels = SOURCES.map((source) => source.value);
  const inflow: StackPoint[] = weeks.map((week, i) => ({
    key: week.start.toISOString(),
    label: `Week of ${format(week.start, "d MMM")}`,
    partial: i === 7,
    values: channels.map(
      (channel) =>
        leads.filter((lead) => {
          const created = new Date(lead.created_at).getTime();
          return (
            lead.source === channel &&
            created >= week.start.getTime() &&
            created < addWeeks(week.start, 1).getTime() &&
            created <= now
          );
        }).length,
    ),
  }));
  // The chart's own series palette, in a fixed order: the channel icon colours are three greys.
  const series: StackSeries[] = SOURCES.map((source) => ({ name: source.label }));

  const byStage: MeterPart[] = PIPELINE_STEPS.map((step) => ({
    id: step,
    name: STAGE_META[step].short,
    value: open.filter((lead) => lead.stage === step).reduce((sum, lead) => sum + (lead.value_estimate ?? 0), 0),
  })).filter((part) => part.value > 0);

  const closedRecent = closed.filter((l) => daysSince(l.updated_at ?? l.created_at, now)! <= 90);
  const winRate = closedRecent.length ? closedRecent.filter((l) => l.stage === "won").length / closedRecent.length : null;
  const top = todos.filter((todo) => todo.count > 0).sort((x, y) => y.count - x.count)[0];

  return (
    <div className="c-page-stack">
      {isError && <RefreshFailed onRetry={() => void refetch()} />}
      <header className="c-page-head">
        <div>
          <h1 className="c-page-title">Dashboard</h1>
          <p className="c-page-sub c-page-updated">
            <span>{`Updated ${refreshedMinutes === 0 ? "just now" : `${refreshedMinutes} min ago`}`}</span>
            <button
              type="button"
              className="c-icon-button c-refresh"
              title="Refresh"
              aria-label="Refresh"
              aria-busy={isFetching || undefined}
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              <RefreshCw size={14} className={isFetching ? "spin" : undefined} />
            </button>
          </p>
        </div>
        <div className="c-page-tools">
          <Segmented<Who>
            label="Which leads"
            value={who}
            onChange={setWho}
            options={[
              { value: "all", label: "Everyone" },
              { value: "mine", label: "Mine" },
            ]}
          />
        </div>
      </header>

      {top && (
        <Link to="/leads" search={top.search} className="dash-next">
          <span className="dash-next-say">
            <small>Next step</small>
            <strong>{top.title}</strong>
            <span>{top.note}</span>
          </span>
          <span className="dash-next-count">{top.count}</span>
          <span className="dash-next-go">
            Open
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </Link>
      )}

      <section className={kpiCols(4)}>
        <DashKpi
          label="New this week"
          value={String(thisWeek)}
          vs={{ current: thisWeek, previous: lastWeek, days: 7 }}
          spark={weeks.map((w) => w.count)}
          sparkTip={(i) => `${weeks[i]?.count ?? 0} in the week of ${format(weeks[i]!.start, "d MMM")}`}
        />
        <DashKpi
          label="Open pipeline"
          tone="info"
          value={euro(pipeline)}
          hint={unvalued.length ? `${unvalued.length} without a value` : `${open.length} open leads`}
        />
        <DashKpi
          label="Win rate"
          tone={winRate == null ? "info" : "good"}
          value={winRate == null ? "—" : `${Math.round(winRate * 100)}%`}
          hint={`${closedRecent.filter((l) => l.stage === "won").length} won, last 90 days`}
        />
        <DashKpi
          label="Needs follow-up"
          tone={stale.length ? "bad" : "good"}
          value={String(stale.length)}
          hint="quiet for 7 days or more"
        />
      </section>

      <div className="c-grid two">
        <StackedBars
          title="Leads in"
          unit="leads"
          caption={`${thisWeek} this week`}
          points={inflow}
          series={series}
          format={(n) => String(Math.round(n))}
        />
        {byStage.length ? (
          <section className="c-card">
            <div className="c-card-head">
              <h2>Pipeline by stage</h2>
            </div>
            <ContextMeter label="Pipeline by stage" of="open pipeline" parts={byStage} format={(n) => euro(n)} />
          </section>
        ) : (
          <section className="c-card">
            <div className="c-card-head">
              <h2>Pipeline by stage</h2>
            </div>
            <p className="c-empty-row">Add an estimated value to open leads to see where the money sits.</p>
          </section>
        )}
      </div>

      <div className="c-grid two">
        <section className="c-card">
          <div className="c-card-head">
            <h2>Open leads by stage</h2>
            <span className="vsp-nums">{`${open.length} open`}</span>
          </div>
          <ul className="dash-stages">
            {stages.map((stage, i) => (
              <li key={stage.step} data-stage={stage.step}>
                <Link to="/leads" search={{ stage: stage.step }}>
                  <span className="dash-stage-name">
                    <i aria-hidden="true" />
                    {stage.label}
                  </span>
                  <span className="dash-stage-track" aria-hidden="true">
                    <b style={{ width: `${Math.max(2, (stage.count / stagePeak) * 100)}%`, animationDelay: `${i * 70}ms` }} />
                  </span>
                  <span className="dash-stage-figs vsp-nums">
                    <strong>{stage.count}</strong>
                    <small>{stage.value ? euro(stage.value) : "no value"}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="c-card">
          <div className="c-card-head">
            <h2>Gone quiet</h2>
            <Link to="/leads" className="c-button quiet small">
              See all
            </Link>
          </div>
          {stale.length ? (
            <ul className="dash-quiet">
              {[...stale]
                .sort((x, y) => (daysSince(y.last_touch_at ?? y.created_at, now) ?? 0) - (daysSince(x.last_touch_at ?? x.created_at, now) ?? 0))
                .slice(0, 5)
                .map((lead) => (
                  <li key={lead.id}>
                    <Link to="/leads" search={{ lead: lead.id }}>
                      <strong translate="no">{lead.company}</strong>
                      <span>{STAGE_META[lead.stage as keyof typeof STAGE_META]?.short ?? lead.stage}</span>
                      <em>{`${daysSince(lead.last_touch_at ?? lead.created_at, now) ?? 0} days`}</em>
                    </Link>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="c-empty-row">Every open lead was touched this week.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function isStale(lead: Lead, now: number) {
  const days = daysSince(lead.last_touch_at ?? lead.created_at, now);
  return days == null || days >= 7;
}

