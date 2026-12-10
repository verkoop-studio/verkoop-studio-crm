import { createFileRoute } from "@tanstack/react-router";
import { Kpi, kpiCols, Score } from "@/components/kit/ui";
import { usePipelineLeads } from "@/hooks/use-pipeline-leads";
import { OPEN_STAGES, SOURCES, labelFor, type Stage } from "@/lib/sales";
import { ChannelIcon, euro } from "@/components/sales-ui";
import { PageHead, LoadFailed } from "@/components/insights/shared";

export const Route = createFileRoute("/_authenticated/sources")({
  head: () => ({ meta: [{ title: "Sources | Sales" }] }),
  component: Sources,
});

type Row = { key: string; leads: number; open: number; won: number; lost: number; wonValue: number; rate: number | null };

function tally(list: { stage: string; value_estimate: number | null }[]): Omit<Row, "key"> {
  const won = list.filter((l) => l.stage === "won");
  const lost = list.filter((l) => l.stage === "lost").length;
  return {
    leads: list.length,
    open: list.filter((l) => OPEN_STAGES.includes(l.stage as Stage)).length,
    won: won.length,
    lost,
    wonValue: won.reduce((s, l) => s + (l.value_estimate ?? 0), 0),
    rate: won.length + lost ? won.length / (won.length + lost) : null,
  };
}

function Sources() {
  const { data: leads = [], isPending, isError, refetch } = usePipelineLeads();

  const channels: Row[] = SOURCES.map((s) => ({ key: s.value, ...tally(leads.filter((l) => l.source === s.value)) }))
    .filter((r) => r.leads > 0)
    .sort((a, b) => b.wonValue - a.wonValue || b.leads - a.leads);
  const campaigns: (Row & { source: string | null })[] = [...new Set(leads.map((l) => l.campaign).filter(Boolean) as string[])]
    .map((name) => {
      const here = leads.filter((l) => l.campaign === name);
      return { key: name, source: here[0]?.source ?? null, ...tally(here) };
    })
    .sort((a, b) => b.wonValue - a.wonValue || b.leads - a.leads);

  const bestRate = channels.filter((c) => c.rate != null && c.won + c.lost >= 2).sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0))[0];
  const mostValue = channels[0];
  const peakValue = Math.max(1, ...channels.map((c) => c.wonValue));
  const name = (key: string) => labelFor(SOURCES, key);

  if (isError && leads.length === 0) return <LoadFailed onRetry={() => void refetch()} />;

  return (
    <div className="c-page-stack">
      <PageHead
        title="Sources"
        sub={isPending ? "Reading where leads come from…" : `${channels.length} channels, ${campaigns.length} campaigns`}
        guide={
          <>
            Where leads came from and how they ended. <strong>Win rate</strong> is won out of won plus lost, so open
            leads do not pull it down. Value won uses each deal&rsquo;s estimate.
          </>
        }
      />

      <section className={kpiCols(4)}>
        <Kpi label="Leads" value={String(leads.length)} hint={`${channels.length} channels`} />
        <Kpi label="Most value won" tone="good" value={mostValue ? name(mostValue.key) : "—"} hint={mostValue ? euro(mostValue.wonValue) : "nothing won yet"} />
        <Kpi label="Best win rate" tone="info" value={bestRate ? name(bestRate.key) : "—"} hint={bestRate ? `${Math.round((bestRate.rate ?? 0) * 100)}% of closed` : "needs 2 closed deals"} />
        <Kpi label="Campaigns" value={String(campaigns.length)} hint={`${leads.filter((l) => !l.campaign).length} leads without one`} />
      </section>

      <section className="c-card">
        <div className="c-card-head">
          <h2>By channel</h2>
          <span>{`${leads.length} leads`}</span>
        </div>
        <div className="c-table-wrap">
          <table className="c-table ins-table src-table">
            <Cols first={1} />
            <thead>
              <tr>
                <th>Channel</th>
                <FigureHeads />
              </tr>
            </thead>
            <tbody>
              {channels.map((c, i) => (
                <tr key={c.key}>
                  <td>
                    <span className="src-name">
                      <ChannelIcon source={c.key} size={14} />
                      <strong>{name(c.key)}</strong>
                    </span>
                  </td>
                  <Figures row={c} peak={peakValue} delay={i * 60} />
                </tr>
              ))}
              {channels.length === 0 && (
                <tr>
                  <td colSpan={6} className="c-empty-row">
                    No leads yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="c-card">
        <div className="c-card-head">
          <h2>By campaign</h2>
        </div>
        <div className="c-table ins-table-wrap">
          <table className="c-table ins-table src-table">
            <Cols first={2} />
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Channel</th>
                <FigureHeads />
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.key}>
                  <td>
                    <strong translate="no">{c.key}</strong>
                  </td>
                  <td>
                    <span className="src-name small">
                      <ChannelIcon source={c.source} size={12} />
                      {c.source ? name(c.source) : "—"}
                    </span>
                  </td>
                  <Figures row={c} peak={peakValue} delay={0} />
                </tr>
              ))}
              {campaigns.length === 0 && (
                <tr>
                  <td colSpan={7} className="c-empty-row">
                    No lead has a campaign yet. The import and the website form fill it in.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* Both tables end in the same five figures at the same widths, so the two cards read as one set. */
function Cols({ first }: { first: number }) {
  return (
    <colgroup>
      {Array.from({ length: first }, (_, i) => (
        <col key={i} />
      ))}
      <col className="src-col-n" />
      <col className="src-col-n" />
      <col className="src-col-n" />
      <col className="src-col-rate" />
      <col className="src-col-value" />
    </colgroup>
  );
}

function FigureHeads() {
  return (
    <>
      <th className="num">Leads</th>
      <th className="num">Open</th>
      <th className="num">Won</th>
      <th>Win rate</th>
      <th className="num">Value won</th>
    </>
  );
}

function Figures({ row, peak, delay }: { row: Row; peak: number; delay: number }) {
  return (
    <>
      <td className="num vsp-nums">{row.leads}</td>
      <td className="num vsp-nums">{row.open}</td>
      <td className="num vsp-nums">{row.won}</td>
      <td>
        <Score value={row.rate} label={`${row.key} win rate`} />
      </td>
      <td className="num">
        <span className="src-value">
          <span className="src-track" aria-hidden="true">
            <b style={{ width: `${(row.wonValue / peak) * 100}%`, animationDelay: `${delay}ms` }} />
          </span>
          <strong className="vsp-nums">{euro(row.wonValue)}</strong>
        </span>
      </td>
    </>
  );
}
