import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { startOfQuarter, subDays } from "date-fns";
import { Kpi, kpiCols } from "@/components/kit/ui";
import { usePipelineLeads } from "@/hooks/use-pipeline-leads";
import { useCurrentUser } from "@/hooks/use-current-user";
import { OPEN_STAGES, PIPELINE_STEPS, STAGE_LIKELY, STAGE_META, type Stage } from "@/lib/sales";
import { CompanyTile, StageBadge, euro } from "@/components/sales-ui";
import { LeadLink, PageHead, Person, WhoSwitch, nameFrom, useProfiles, type Who, LoadFailed } from "@/components/insights/shared";

export const Route = createFileRoute("/_authenticated/forecast")({
  head: () => ({ meta: [{ title: "Forecast | Sales" }] }),
  component: Forecast,
});

const pct = (n: number) => `${Math.round(n * 100)}%`;

function Forecast() {
  const [who, setWho] = useState<Who>("all");
  const { data: me } = useCurrentUser();
  const { data: all = [], isPending, isError, refetch } = usePipelineLeads();
  const { data: profiles = [] } = useProfiles();
  const leads = who === "mine" && me ? all.filter((l) => l.owner_id === me.id) : all;

  const open = leads.filter((l) => OPEN_STAGES.includes(l.stage as Stage));
  const weight = (l: (typeof open)[number]) => (l.value_estimate ?? 0) * STAGE_LIKELY[l.stage as Stage];
  const openValue = open.reduce((s, l) => s + (l.value_estimate ?? 0), 0);
  const weighted = open.reduce((s, l) => s + weight(l), 0);
  const quarter = startOfQuarter(new Date()).getTime();
  const wonQuarter = leads.filter((l) => l.stage === "won" && Date.parse(l.updated_at ?? l.created_at) >= quarter);
  const wonValue = wonQuarter.reduce((s, l) => s + (l.value_estimate ?? 0), 0);
  const recent = leads.filter((l) => (l.stage === "won" || l.stage === "lost") && Date.parse(l.updated_at ?? l.created_at) >= subDays(new Date(), 90).getTime());
  const winRate = recent.length ? recent.filter((l) => l.stage === "won").length / recent.length : null;

  const stages = PIPELINE_STEPS.map((step) => {
    const here = open.filter((l) => l.stage === step);
    const value = here.reduce((s, l) => s + (l.value_estimate ?? 0), 0);
    return { step, count: here.length, value, weighted: value * STAGE_LIKELY[step] };
  });
  const peak = Math.max(1, ...stages.map((s) => s.value));

  const owners = [...new Set(open.map((l) => l.owner_id))]
    .map((id) => {
      const mine = open.filter((l) => l.owner_id === id);
      return {
        id,
        name: nameFrom(profiles, id),
        count: mine.length,
        value: mine.reduce((s, l) => s + (l.value_estimate ?? 0), 0),
        weighted: mine.reduce((s, l) => s + weight(l), 0),
      };
    })
    .sort((a, b) => b.weighted - a.weighted);

  const biggest = [...open].filter((l) => l.value_estimate).sort((a, b) => weight(b) - weight(a)).slice(0, 6);

  if (isError && all.length === 0) return <LoadFailed onRetry={() => void refetch()} />;

  return (
    <div className="c-page-stack">
      <PageHead
        title="Forecast"
        sub={isPending ? "Reading the pipeline…" : `${euro(weighted)} expected from ${euro(openValue)} open`}
        guide={
          <>
            Each open lead counts for its value times the chance its stage closes: New {pct(STAGE_LIKELY.new)}, Contacted{" "}
            {pct(STAGE_LIKELY.contacted)}, Engaged {pct(STAGE_LIKELY.engaged)}, Meeting {pct(STAGE_LIKELY.meeting)}, Closing{" "}
            {pct(STAGE_LIKELY.proposal)}. Leads without a value count as zero.
          </>
        }
      >
        <WhoSwitch value={who} onChange={setWho} />
      </PageHead>

      <section className={kpiCols(4)}>
        <Kpi label="Open pipeline" value={euro(openValue)} hint={`${open.length} open leads`} />
        <Kpi label="Weighted" tone="info" value={euro(weighted)} hint="value × chance to close" info="The pipeline as it is likely to land: each lead's value times its stage's chance." />
        <Kpi label="Won this quarter" tone="good" value={euro(wonValue)} hint={`${wonQuarter.length} deals`} />
        <Kpi label="Win rate" tone={winRate == null ? "info" : "good"} value={winRate == null ? "—" : pct(winRate)} hint="closed in 90 days" />
      </section>

      <section className="c-card">
        <div className="c-card-head">
          <h2>By stage</h2>
          <span className="fc-legend">
            <i data-kind="open" /> Open value <i data-kind="weighted" /> Weighted
          </span>
        </div>
        <ul className="fc-stages">
          {stages.map((s, i) => (
            <li key={s.step} data-stage={s.step}>
              <span className="fc-name">
                <StageBadge stage={s.step} />
                <small className="vsp-nums">{`${s.count} · ${pct(STAGE_LIKELY[s.step])}`}</small>
              </span>
              <span className="fc-track" aria-hidden="true">
                <b className="fc-open" style={{ width: `${(s.value / peak) * 100}%`, animationDelay: `${i * 70}ms` }} />
                <b className="fc-weighted" style={{ width: `${(s.weighted / peak) * 100}%`, animationDelay: `${i * 70 + 120}ms` }} />
              </span>
              <span className="fc-figs vsp-nums">
                <strong>{euro(s.weighted)}</strong>
                <small>{`of ${euro(s.value)}`}</small>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="c-grid two ins-pair">
        <section className="c-card">
          <div className="c-card-head">
            <h2>By owner</h2>
          </div>
          <div className="c-table ins-table-wrap">
            <table className="c-table ins-table">
              <thead>
                <tr>
                  <th>Owner</th>
                  <th className="num">Leads</th>
                  <th className="num">Open</th>
                  <th className="num">Weighted</th>
                </tr>
              </thead>
              <tbody>
                {owners.map((o) => (
                  <tr key={o.id ?? "none"}>
                    <td>
                      <Person id={o.id} name={o.name} />
                    </td>
                    <td className="num vsp-nums">{o.count}</td>
                    <td className="num vsp-nums">{euro(o.value)}</td>
                    <td className="num vsp-nums">
                      <strong>{euro(o.weighted)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="c-card">
          <div className="c-card-head">
            <h2>Most likely to land</h2>
          </div>
          {biggest.length ? (
            <ul className="up-plain">
              {biggest.map((lead) => (
                <li key={lead.id}>
                  <LeadLink lead={lead}>
                    <CompanyTile company={lead.company} size={28} />
                    <span className="up-who">
                      <strong translate="no">{lead.company}</strong>
                      <span>
                        <span className="vsp-nums">{euro(lead.value_estimate ?? 0)}</span> · <span>{STAGE_META[lead.stage as Stage].short}</span>
                      </span>
                    </span>
                    <span className="fc-chance vsp-nums">{euro(weight(lead))}</span>
                  </LeadLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="c-empty-row">Put a value on open leads to see what is likely to land.</p>
          )}
        </section>
      </div>
    </div>
  );
}
