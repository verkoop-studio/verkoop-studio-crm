import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/rare/toast";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { pipelineQueryKey, usePipelineLeads, type Lead } from "@/hooks/use-pipeline-leads";
import { LeadCategoryFilter } from "@/components/LeadCategories";
import { matchesLeadCategory, type LeadCategoryFilterValue } from "@/lib/lead-categories";
import { PIPELINE_STEPS, STAGE_META, type Stage } from "@/lib/sales";
import { STAGE_LIKELY } from "@/lib/sales";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { ChannelGlyph, CompanyTile, RefreshFailed, Segmented, channelMark, euro, lastTouch } from "@/components/sales-ui";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "@/components/kit/icons";
import { Avatar } from "@/components/kit/avatar";
import { Figure } from "@/components/kit/figure";

// The board lives under Leads now, as its Board tab. Old links land there.
export const Route = createFileRoute("/_authenticated/prospectflow")({
  beforeLoad: () => {
    throw redirect({ to: "/leads", search: { view: "board" } });
  },
});

type Who = "all" | "mine";

const COLUMN_DOT: Record<Stage, string> = {
  new: "var(--vsp-stage-new)",
  contacted: "var(--vsp-stage-contacted)",
  engaged: "var(--vsp-stage-engaged)",
  meeting: "var(--vsp-stage-meeting)",
  proposal: "var(--vsp-stage-closing)",
  won: "var(--vsp-good-ink)",
  lost: "var(--vsp-bad)",
};

const SHOWN_PER_COLUMN = 6;

const LIKELY = STAGE_LIKELY;

/*
 * Five columns, and no more.
 *
 * Won and lost are not columns here: they sit in a strip under the board,
 * because a finished deal is an outcome, not a column you drag through. The
 * Everyone/Mine control rewrites the column headers as well as the cards —
 * the count becomes "11 of 28", and the value and the unvalued line follow —
 * so the header never describes a set that is no longer on screen.
 */
export function ProspectFlow({ company }: { company: { id: string } }) {
  const { data: me } = useCurrentUser();
  const client = useQueryClient();
  const [who, setWho] = useState<Who>("all");
  const [category, setCategory] = useState<LeadCategoryFilterValue>("all");
  const [expanded, setExpanded] = useState<Set<Stage>>(new Set());
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);

  const { data: profiles = [] } = useQuery({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, full_name, email");
      if (error) throw error;
      return data;
    },
  });
  const nameOf = (id: string | null) =>
    profiles.find((p) => p.id === id)?.full_name ??
    profiles.find((p) => p.id === id)?.email ??
    null;

  const { data: all = [], isPending, isError, refetch } = usePipelineLeads();
  const scoped = all.filter((lead) => matchesLeadCategory(lead, category));
  const leads = who === "mine" && me ? scoped.filter((l) => l.owner_id === me.id) : scoped;

  const move = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: Stage }) => {
      const { data, error } = await supabase
        .from("leads")
        .update({ stage })
        .eq("id", id)
        .select("id")
        .single();
      if (error || !data) throw error ?? new Error("Update failed");
    },
    onMutate: async ({ id, stage }) => {
      await client.cancelQueries({ queryKey: pipelineQueryKey });
      const previous = client.getQueryData<Lead[]>(pipelineQueryKey);
      client.setQueryData<Lead[]>(pipelineQueryKey, (rows) =>
        rows?.map((row) => (row.id === id ? { ...row, stage } : row)),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) client.setQueryData(pipelineQueryKey, context.previous);
      toast.error("Move failed. Please try again.");
    },
    onSuccess: (_data, { stage }) => toast.success(`Moved to ${STAGE_META[stage].short}`),
    onSettled: () => client.invalidateQueries({ queryKey: ["leads"] }),
  });

  if (isPending) return <BoardSkeleton />;
  // Same as the dashboard: only replace the board when there is nothing on it.
  if (isError && all.length === 0) {
    return (
      <div role="alert" className="c-card board-failed">
        Loading failed.{" "}
        <button type="button" className="c-button quiet small" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  }

  const open = leads.filter((lead) => PIPELINE_STEPS.includes(lead.stage as Stage));
  const openValue = open.reduce((sum, lead) => sum + (lead.value_estimate ?? 0), 0);
  const allOpen = scoped.filter((lead) => PIPELINE_STEPS.includes(lead.stage as Stage));
  const weighted = open.reduce((sum, lead) => sum + (lead.value_estimate ?? 0) * LIKELY[lead.stage as Stage], 0);

  const won = leads.filter((lead) => lead.stage === "won");
  const lost = leads.filter((lead) => lead.stage === "lost");
  const closed = won.length + lost.length;
  const wonValue = won.reduce((sum, lead) => sum + (lead.value_estimate ?? 0), 0);

  return (
    <div className="board-page flex flex-col gap-3.5">
      {isError && <RefreshFailed onRetry={() => void refetch()} />}
      <div className="c-toolbar">
        <span className="board-figs vsp-nums">
          <span>
            <strong>{open.length}</strong> open
          </span>
          <span>
            <strong>
              <Figure value={euro(openValue)} />
            </strong>{" "}
            pipeline
          </span>
          <span>
            <strong>
              <Figure value={euro(weighted)} />
            </strong>{" "}
            weighted
          </span>
          <span className="board-hint">Drag a card to move it.</span>
        </span>
        <div className="c-toolbar-end">
          <Segmented<Who>
            label="Show"
            value={who}
            onChange={setWho}
            options={[
              { value: "all", label: "Everyone" },
              { value: "mine", label: "Mine" },
            ]}
          />
        </div>
      </div>

      <LeadCategoryFilter companyId={company.id} leads={all} value={category} onChange={setCategory} />

      <div className="overflow-x-auto pb-1">
        <LayoutGroup>
          <div className="board">
            {PIPELINE_STEPS.map((step, column) => {
              const cards = open
                .filter((lead) => lead.stage === step)
                .sort(
                  (a, b) =>
                    Date.parse(b.last_touch_at ?? b.created_at) -
                    Date.parse(a.last_touch_at ?? a.created_at),
                );
              const everyone = allOpen.filter((lead) => lead.stage === step);
              const value = cards.reduce((sum, lead) => sum + (lead.value_estimate ?? 0), 0);
              const blank = cards.filter((lead) => lead.value_estimate == null).length;
              const isOpen = expanded.has(step);
              const shown = isOpen ? cards : cards.slice(0, SHOWN_PER_COLUMN);
              const more = cards.length - shown.length;

              return (
                <section
                  key={step}
                  aria-label={STAGE_META[step].short}
                  onDragOver={(event) => {
                    if (!dragging || move.isPending) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    setOver(step);
                  }}
                  onDragLeave={(event) => {
                    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                    setOver((current) => (current === step ? null : current));
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const id = event.dataTransfer.getData("text/plain");
                    setOver(null);
                    setDragging(null);
                    const lead = leads.find((l) => l.id === id);
                    if (lead && lead.stage !== step) move.mutate({ id, stage: step });
                  }}
                  className="board-col"
                  data-stage={step}
                  data-over={over === step || undefined}
                  style={{ "--stage": COLUMN_DOT[step], animationDelay: `${column * 60}ms` } as React.CSSProperties}
                >
                  <header className="board-head">
                    <span className="board-title">
                      <i aria-hidden="true" />
                      <span>{STAGE_META[step].short}</span>
                      <span className="board-count vsp-nums">
                        {who === "mine" ? `${cards.length} of ${everyone.length}` : cards.length}
                      </span>
                    </span>
                    <span className="board-value vsp-nums">
                      <Figure value={euro(value)} />
                      <small>{`${Math.round(LIKELY[step] * 100)}% likely`}</small>
                      {blank > 0 && <small className="board-blank">{`${blank} not valued`}</small>}
                    </span>
                  </header>

                  <div className="board-cards">
                    {shown.map((lead, index) => (
                      <BoardCard
                        key={lead.id}
                        lead={lead}
                        index={index}
                        owner={nameOf(lead.owner_id)}
                        dragging={dragging === lead.id}
                        locked={move.isPending}
                        onDrag={(id) => setDragging(id)}
                        onDragDone={() => {
                          setDragging(null);
                          setOver(null);
                        }}
                      />
                    ))}

                    {more > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpanded(new Set([...expanded, step]))}
                        className="board-more"
                      >
                        {`${more} more in ${STAGE_META[step].short}`}
                      </button>
                    )}

                    {cards.length === 0 && (
                      <span className="board-empty">Nothing here. Drop a card in, or move one along from the left.</span>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      {/* Outcomes, outside the flow */}
      <div className="board-outcomes">
        <span className="board-outcomes-say">
          <strong>Won and lost sit outside the flow</strong>
          <span>a finished deal is an outcome, not a column you drag through</span>
        </span>
        <span className="board-outcome" data-tone="good">
          <i aria-hidden="true" />
          <span>Won</span>
          <strong className="vsp-nums">
            <Figure value={String(won.length)} />
          </strong>
          <small className="vsp-nums">{euro(wonValue)}</small>
        </span>
        <span className="board-outcome" data-tone="bad">
          <i aria-hidden="true" />
          <span>Lost</span>
          <strong className="vsp-nums">
            <Figure value={String(lost.length)} />
          </strong>
        </span>
        <span className="board-outcome">
          <span>Win rate</span>
          <strong className="vsp-nums">{closed ? `${Math.round((won.length / closed) * 100)}%` : "—"}</strong>
        </span>
        <Link to="/dashboard" className="c-button quiet small board-back">
          Back to the dashboard
        </Link>
      </div>
    </div>
  );
}

/** When the next step is due, as a short tag: late, today, tomorrow or a date. */
function dueOf(at: string | null | undefined) {
  if (!at) return null;
  const day = new Date(`${at.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(day.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((day.getTime() - today.getTime()) / 86_400_000);
  if (diff < 0) return { text: format(day, "d MMM"), tone: "bad" as const };
  if (diff === 0) return { text: "Today", tone: "warn" as const };
  if (diff === 1) return { text: "Tomorrow", tone: undefined };
  return { text: format(day, "d MMM"), tone: undefined };
}

/** Short channel names for the tag on a card. */
const CHANNEL_TAG: Record<string, string> = {
  "Email outreach": "Email",
  LinkedIn: "LinkedIn",
  "Ads and inbound": "Ads",
  Referral: "Referral",
  "Website request": "Website",
  "CSV import": "CSV",
};

function BoardCard({
  lead,
  index,
  owner,
  dragging,
  locked,
  onDrag,
  onDragDone,
}: {
  lead: Lead;
  index: number;
  owner: string | null;
  dragging: boolean;
  locked: boolean;
  onDrag: (id: string) => void;
  onDragDone: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const touch = lastTouch(lead.last_touch_at ?? lead.created_at);
  const mark = channelMark(lead.source);
  const channel = mark ? (CHANNEL_TAG[mark.label] ?? mark.label) : null;
  const due = dueOf(lead.next_step_at);
  // Ten ticks of warmth: a lead touched today fills the bar, one quiet for two weeks shows a single red tick.
  const warmth = touch.days == null ? 1 : Math.max(1, 10 - Math.round(touch.days * 0.7));
  return (
    <motion.div
      {...(reduced ? {} : { layout: "position" as const, layoutId: `lead-${lead.id}` })}
      initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        layout: { type: "spring", stiffness: 420, damping: 36 },
        default: { duration: 0.32, ease: [0.22, 1, 0.36, 1], delay: Math.min(index, 8) * 0.035 },
      }}
    >
      <Link
        to="/leads"
        search={{ lead: lead.id }}
        draggable={!locked}
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", lead.id);
          event.dataTransfer.effectAllowed = "move";
          onDrag(lead.id);
        }}
        onDragEnd={onDragDone}
        className="board-card"
        data-stale={touch.stale || undefined}
        data-dragging={dragging || undefined}
      >
        <span className="board-card-top">
          <span className="board-card-co">
            <CompanyTile company={lead.company} size={22} />
            <span translate="no">{lead.company}</span>
          </span>
          {channel && (
            <span className="board-card-via" title={mark?.label}>
              <ChannelGlyph source={lead.source} size={12} />
            </span>
          )}
        </span>

        <span className="board-card-title">
          <strong translate="no">
            {lead.contact_name || lead.company}
            {lead.flagged && <span className="lead-star" role="img" aria-label="Starred">★</span>}
          </strong>
          <span data-empty={!lead.next_step || undefined}>{lead.next_step || "No next step yet"}</span>
        </span>

        <span className="board-card-money">
          <span className="board-value-line vsp-nums" data-blank={lead.value_estimate == null || undefined}>
            {lead.value_estimate == null ? "Not valued" : euro(lead.value_estimate)}
          </span>
          {due && (
            <span className="board-due" data-tone={due.tone}>
              <CalendarIcon size={12} />
              {due.text}
            </span>
          )}
          {(lead.priority ?? 0) >= 4 && <span className="board-tag" data-tone="hot">Priority</span>}
        </span>

        <span className="board-card-foot">
          <span className="board-owner">
            {owner ? <Avatar name={owner} size={20} /> : <span className="board-unowned" aria-hidden="true" />}
            <span>{owner ? owner.split(/[\s@]/)[0] : "No owner yet"}</span>
          </span>
          <span className="board-warmth" title={`Last touch: ${touch.text}`} aria-label={`Last touch: ${touch.text}`}>
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} data-on={i < warmth || undefined} style={{ "--tick": i } as React.CSSProperties} />
            ))}
          </span>
        </span>
      </Link>
    </motion.div>
  );
}

/** Five columns of placeholder cards while the leads load. */
function BoardSkeleton() {
  return (
    <div role="status" aria-label="Loading the board" className="flex flex-col gap-3.5">
      <span className="sk sk-title" style={{ width: 280, height: 24 }} />
      <div className="overflow-x-auto pb-1">
        <div className="board">
          {PIPELINE_STEPS.map((step, column) => (
            <div key={step} className="board-col board-col-sk">
              <div className="board-head">
                <span className="sk sk-line" style={{ width: "55%", animationDelay: `${column * 60}ms` }} />
                <span className="sk sk-line short" style={{ animationDelay: `${column * 60}ms` }} />
              </div>
              <div className="board-cards">
                {Array.from({ length: 4 - (column % 2) }, (_, i) => (
                  <span key={i} className="sk" style={{ height: 96, borderRadius: 12, animationDelay: `${(column + i) * 70}ms` }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
