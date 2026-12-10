import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { addDays, format, nextMonday } from "date-fns";
import { Kpi, kpiCols, EmptyRow } from "@/components/kit/ui";
import { Check, Clock, ArrowRight } from "@/components/kit/icons";
import { toast } from "@/components/rare/toast";
import { supabase } from "@/integrations/supabase/client";
import { usePipelineLeads, pipelineQueryKey, type Lead } from "@/hooks/use-pipeline-leads";
import { useCurrentUser } from "@/hooks/use-current-user";
import { OPEN_STAGES, type Stage } from "@/lib/sales";
import { CompanyTile, StageBadge, euro } from "@/components/sales-ui";
import { LeadLink, PageHead, Person, WhoSwitch, daysUntil, localDate, nameFrom, useProfiles, type Who, LoadFailed } from "@/components/insights/shared";

export const Route = createFileRoute("/_authenticated/coming-up")({
  head: () => ({ meta: [{ title: "Coming up | Sales" }] }),
  component: ComingUp,
});

type Group = { key: string; title: string; tone?: "bad" | "warn"; leads: Lead[] };

function ComingUp() {
  const [who, setWho] = useState<Who>("all");
  const { data: me } = useCurrentUser();
  const { data: all = [], isPending, isError, refetch } = usePipelineLeads();
  const { data: profiles = [] } = useProfiles();
  const queryClient = useQueryClient();

  const open = all.filter((l) => OPEN_STAGES.includes(l.stage as Stage) && (who === "all" || l.owner_id === me?.id));
  const planned = open.filter((l) => l.next_step_at).sort((a, b) => (a.next_step_at ?? "").localeCompare(b.next_step_at ?? ""));
  const unplanned = open.filter((l) => !l.next_step_at).sort((a, b) => (b.value_estimate ?? 0) - (a.value_estimate ?? 0));
  const weekLeft = 7 - ((new Date().getDay() + 6) % 7); // days until next Monday
  const by = (test: (d: number) => boolean) => planned.filter((l) => test(daysUntil(l.next_step_at!)));
  const groups: Group[] = [
    { key: "overdue", title: "Overdue", tone: "bad" as const, leads: by((d) => d < 0) },
    { key: "today", title: "Today", tone: "warn" as const, leads: by((d) => d === 0) },
    { key: "tomorrow", title: "Tomorrow", leads: by((d) => d === 1) },
    { key: "week", title: "Later this week", leads: by((d) => d > 1 && d < weekLeft) },
    { key: "later", title: "Later", leads: by((d) => d >= weekLeft && d > 1) },
  ].filter((g) => g.leads.length > 0);
  const count = (key: string) => groups.find((g) => g.key === key)?.leads.length ?? 0;

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Lead> }) => {
      const { error } = await supabase.from("leads").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: pipelineQueryKey }),
    onError: (error: Error) => toast.error(error.message),
  });
  const done = (lead: Lead) =>
    update.mutate(
      { id: lead.id, patch: { next_step: null, next_step_at: null } },
      { onSuccess: () => toast.success("Step done", { description: "Plan the next one from the lead." }) },
    );
  const moveTo = (lead: Lead, day: Date, label: string) =>
    update.mutate(
      { id: lead.id, patch: { next_step_at: format(day, "yyyy-MM-dd") } },
      { onSuccess: () => toast.success(`Moved to ${label}`) },
    );

  if (isError && all.length === 0) return <LoadFailed onRetry={() => void refetch()} />;

  return (
    <div className="c-page-stack">
      <PageHead
        title="Coming up"
        sub={isPending ? "Reading your next steps…" : `${planned.length} next steps planned, ${count("overdue")} overdue`}
        guide={
          <>
            Every open lead&rsquo;s next step, by the day it is due. Mark one <strong>done</strong> when it happened, or
            move it to another day. Plan a step on the lead itself.
          </>
        }
      >
        <WhoSwitch value={who} onChange={setWho} />
      </PageHead>

      <section className={kpiCols(4)}>
        <Kpi label="Overdue" tone={count("overdue") ? "bad" : "good"} value={String(count("overdue"))} hint="past their day" />
        <Kpi label="Due today" tone="info" value={String(count("today"))} hint="on today's list" />
        <Kpi label="This week" value={String(count("today") + count("tomorrow") + count("week"))} hint="today to Sunday" />
        <Kpi
          label="No next step"
          tone={unplanned.length ? "bad" : "good"}
          value={String(unplanned.length)}
          hint={`of ${open.length} open leads`}
          info="Open leads with nothing planned. They drift out of view first."
        />
      </section>

      <div className="ins-split">
        <div className="ins-col">
          {!isPending && groups.length === 0 && (
            <EmptyRow head="Nothing planned" body="Open a lead and add its next step. It shows up here on the day." />
          )}
          {groups.map((group) => (
            <section key={group.key} className="c-card up-group" data-tone={group.tone}>
              <div className="c-card-head">
                <h2>{group.title}</h2>
                <span className="up-count vsp-nums">{group.leads.length}</span>
              </div>
              <ul className="up-list">
                {group.leads.map((lead) => {
                  const days = daysUntil(lead.next_step_at!);
                  return (
                    <li key={lead.id}>
                      <LeadLink lead={lead}>
                        <CompanyTile company={lead.company} size={32} />
                        <span className="up-who">
                          <strong translate="no">{lead.company}</strong>
                          <span>{lead.next_step || "No step written"}</span>
                        </span>
                      </LeadLink>
                      <span className="up-due" data-tone={days < 0 ? "bad" : days === 0 ? "warn" : undefined}>
                        {days < 0 ? `${-days} ${-days === 1 ? "day" : "days"} late` : days === 0 ? "Today" : localDate(new Date(`${lead.next_step_at!.slice(0, 10)}T00:00:00`), { weekday: "short", day: "numeric", month: "short" })}
                      </span>
                      <StageBadge stage={lead.stage} />
                      <Person id={lead.owner_id} name={nameFrom(profiles, lead.owner_id)} />
                      <span className="up-acts">
                        <button type="button" className="c-icon-button row-act" title="Move to tomorrow" aria-label={`Move ${lead.company} to tomorrow`} onClick={() => moveTo(lead, addDays(new Date(), 1), "tomorrow")}>
                          <Clock size={13} />
                        </button>
                        <button type="button" className="c-icon-button row-act" title="Move to next Monday" aria-label={`Move ${lead.company} to next week`} onClick={() => moveTo(lead, nextMonday(new Date()), "next Monday")}>
                          <ArrowRight size={13} />
                        </button>
                        <button type="button" className="c-icon-button row-act up-done" title="Done" aria-label={`Mark the step for ${lead.company} done`} onClick={() => done(lead)}>
                          <Check size={13} />
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <section className="c-card up-side">
          <div className="c-card-head">
            <h2>No next step yet</h2>
            <Link to="/leads" className="c-button quiet small">
              All leads
            </Link>
          </div>
          {unplanned.length === 0 ? (
            <p className="c-empty-row">Every open lead has a plan.</p>
          ) : (
            <ul className="up-plain">
              {unplanned.slice(0, 8).map((lead) => (
                <li key={lead.id}>
                  <LeadLink lead={lead}>
                    <CompanyTile company={lead.company} size={28} />
                    <span className="up-who">
                      <strong translate="no">{lead.company}</strong>
                      <span>{lead.value_estimate == null ? "Not valued" : euro(lead.value_estimate)}</span>
                    </span>
                    <span className="up-plan">
                      Plan
                      <ArrowRight size={12} aria-hidden="true" />
                    </span>
                  </LeadLink>
                </li>
              ))}
            </ul>
          )}
          {unplanned.length > 8 && <p className="up-more">{`and ${unplanned.length - 8} more, by value`}</p>}
        </section>
      </div>
    </div>
  );
}
