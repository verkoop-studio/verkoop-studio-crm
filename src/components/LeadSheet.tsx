import { useRef, useState, type ReactNode } from "react";
import { Field } from "@/components/bencho/field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/rare/toast";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useCurrentUser } from "@/hooks/use-current-user";
import { DateField } from "@/components/kit/date-picker";
import { SidePanel } from "@/components/kit/side-panel";
import { ArrowUpRight, Building2 as Building, Flag, Globe, Mail, MapPin, Megaphone, Pencil, Phone, Tag, Trash2, Users } from "@/components/kit/icons";
import { FilterPill, MenuItem, MenuLabel } from "@/components/kit/menu";
import { PlatformMark } from "@/components/kit/brand";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import type { Lead } from "@/hooks/use-pipeline-leads";
import {
  CHANNELS,
  PIPELINE_STEPS,
  SOURCES,
  STAGE_META,
  labelFor,
  priorityLabel,
  type Channel,
  type Stage,
} from "@/lib/sales";
import {
  documentSize,
  documentTitle,
  listLeadDocuments,
  openLeadDocument,
  uploadLeadDocument,
  type DocumentKind,
} from "@/lib/lead-documents";
import {
  ChannelGlyph,
  ChannelIcon,
  CompanyTile,
  OwnerAvatar,
  Segmented,
  StageBadge,
  channelMark,
  euro,
  lastTouch,
  stageSkin,
} from "@/components/sales-ui";

type LeadUpdate = Database["public"]["Tables"]["leads"]["Update"];
type Profile = { id: string; full_name: string | null; email: string | null };

/** The icons the log chips and the history rows share. */
const KIND_ICON: Record<Channel | "stage", string> = {
  call: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  email: "M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zm0 1 10 6 10-6",
  linkedin:
    "M4 9h4v11H4zM6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4M11 20V9h4v1.6c.7-1 1.9-1.9 3.6-1.9 2.6 0 4.4 1.7 4.4 5V20h-4v-5.3c0-1.6-.7-2.6-2.1-2.6-1.2 0-1.9.8-2.2 1.6-.1.3-.1.7-.1 1.1V20z",
  meeting:
    "M4 5.5h16a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1M3 10h18M8 3v4M16 3v4",
  ads: "m3 11 18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6",
  note: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  stage: "M5 12h13M13 6l6 6-6 6",
};

const KIND_SKIN: Record<string, { bg: string; ink: string }> = {
  call: { bg: "var(--vsp-accent-tint)", ink: "var(--vsp-accent-ink)" },
  email: { bg: "var(--vsp-accent-tint)", ink: "var(--vsp-accent-ink)" },
  linkedin: { bg: "var(--vsp-accent-tint)", ink: "var(--vsp-accent-ink)" },
  meeting: { bg: "var(--vsp-warn-bg)", ink: "var(--vsp-warn)" },
  ads: { bg: "var(--vsp-accent-tint)", ink: "var(--vsp-accent-ink)" },
  note: { bg: "var(--vsp-chip-quiet)", ink: "var(--vsp-text)" },
};

/** The order the canvas puts the kinds in, which is not the order they are declared. */
const KIND_ORDER = (["call", "email", "linkedin", "meeting", "ads", "note"] as const).map((value) =>
  CHANNELS.find((channel) => channel.value === value)!,
);

/** What the box under the kind chips suggests you write. */
const PLACEHOLDER: Record<Channel, string> = {
  call: "What did they actually say?",
  email: "What did you send them?",
  linkedin: "Connected, or sent a note about what?",
  meeting: "When is it, where, and who is coming?",
  ads: "What did they come back to the site for?",
  note: "Something worth remembering next time.",
};

/*
 * One lead, opened.
 *
 * The canvas changed the shape of this sheet, not only its paint. Deal value
 * and stage are one panel split by a hairline, so the two halves can never end
 * up different heights. Logging a contact is a row of chips and a box, not a
 * dropdown inside a collapsed section. Everything that used to hide behind a
 * <details> is simply on the page in the order you work through it.
 */
export function LeadSheet({
  lead,
  profiles,
  onClose,
}: {
  lead: Lead;
  profiles: Profile[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: me } = useCurrentUser();
  const canEdit = Boolean(me) && !lead.deleted_at;
  // Team leaders and admins hand leads out; reps see the owner but cannot change it.
  const canAssign = canEdit && Boolean(me?.roles.some((role) => role === "admin" || role === "team_leader"));
  const people = profiles;

  const patch = useMutation({
    mutationFn: async (update: LeadUpdate) => {
      const { error } = await supabase
        .from("leads")
        .update(update)
        .eq("id", lead.id)
        .select("id")
        .single();
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leads"] }),
    onError: (error: Error) => toast.error(error.message),
  });

  const save = (update: LeadUpdate) => patch.mutateAsync(update);

  const nameOf = (id: string | null) =>
    profiles.find((p) => p.id === id)?.full_name ??
    profiles.find((p) => p.id === id)?.email ??
    null;

  const ownerName = nameOf(lead.owner_id);
  const touch = lastTouch(lead.last_touch_at ?? lead.created_at);
  const channel = channelMark(lead.source);

  const [tab, setTab] = useState<"activity" | "details" | "files">("activity");
  const still = useReducedMotion() ?? false;

  return (
    <SidePanel
      open
      wide
      onClose={onClose}
      title={lead.company}
      sub={
        <>
          <span translate="no">{[lead.contact_name, lead.city].filter(Boolean).join(" · ")}</span>
          {lead.contact_name || lead.city ? " · " : ""}
          {`via ${channel.label.toLowerCase()}`}
        </>
      }
      foot={
        lead.deleted_at ? (
          <button
            type="button"
            className="c-button"
            disabled={patch.isPending}
            onClick={() => void save({ deleted_at: null }).then(() => toast.success("Lead restored"))}
          >
            Restore from the bin
          </button>
        ) : (
          <button
            type="button"
            className="c-button danger sheet-bin"
            disabled={!canEdit || patch.isPending}
            onClick={() => {
              void save({ deleted_at: new Date().toISOString() }).then(() => {
                toast.success("Moved to the bin");
                onClose();
              });
            }}
          >
            <Trash2 size={14} aria-hidden="true" />
            Move to the bin
          </button>
        )
      }
    >
      <div className="sheet-tags">
        <button
          type="button"
          className="sheet-star"
          aria-pressed={lead.flagged}
          aria-label={lead.flagged ? "Remove the star" : "Star this lead"}
          title={lead.flagged ? "Starred" : "Star this lead"}
          disabled={!canEdit}
          onClick={() => void save({ flagged: !lead.flagged })}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" />
          </svg>
        </button>
        <StageBadge stage={lead.stage} />
        <FilterPill
          className="sheet-pick"
          value={
            <span className="c-chip sheet-tag" data-tone={lead.priority >= 4 ? "high" : lead.priority === 3 ? "mid" : undefined}>
              {priorityLabel(lead.priority)}
            </span>
          }
        >
          {(close) => (
            <>
              <MenuLabel>Priority</MenuLabel>
              {[5, 4, 3, 2, 1].map((level) => (
                <MenuItem
                  key={level}
                  selected={lead.priority === level}
                  disabled={!canEdit}
                  onSelect={() => {
                    void save({ priority: level });
                    close();
                  }}
                >
                  {priorityLabel(level)}
                </MenuItem>
              ))}
            </>
          )}
        </FilterPill>
        <FilterPill
          className="sheet-pick"
          value={
            <span className="c-chip sheet-tag sheet-owner">
              <OwnerAvatar id={lead.owner_id} name={ownerName} size={18} />
              {ownerName ? <span translate="no">{ownerName.split(" ")[0]}</span> : "No owner"}
            </span>
          }
        >
          {(close) => (
            <>
              <MenuLabel>Owner</MenuLabel>
              {people.map((person) => (
                <MenuItem
                  key={person.id}
                  selected={lead.owner_id === person.id}
                  disabled={!canAssign}
                  icon={<OwnerAvatar id={person.id} name={person.full_name ?? person.email} size={20} />}
                  onSelect={() => {
                    void save({ owner_id: person.id });
                    close();
                  }}
                >
                  <span translate="no">{person.full_name ?? person.email}</span>
                </MenuItem>
              ))}
              <MenuItem
                selected={!lead.owner_id}
                disabled={!canAssign}
                icon={<OwnerAvatar id={null} name={null} size={18} />}
                onSelect={() => {
                  void save({ owner_id: null });
                  close();
                }}
              >
                Nobody yet
              </MenuItem>
            </>
          )}
        </FilterPill>
        <span className="sheet-touch">{`Last touch ${touch.text.toLowerCase()}`}</span>
      </div>

      <div className="c-tabs c-tabs-ruled" role="tablist" aria-label="Lead">
        {(
          [
            ["activity", "Activity"],
            ["details", "Details"],
            ["files", "Files"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className="c-tab"
            onClick={() => setTab(key)}
          >
            <span className="c-tab-label" data-text={label}>
              {label}
            </span>
            {tab === key && (
              <motion.span
                layoutId="sheet-tab-line"
                className="c-tab-line"
                transition={still ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40, mass: 0.6 }}
              />
            )}
          </button>
        ))}
      </div>

      <motion.div
        key={tab}
        role="tabpanel"
        className="sheet-pane"
        initial={still ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        {tab === "activity" && (
          <>
            <NextStep lead={lead} canEdit={canEdit} onSave={save} />
            <LogSomething lead={lead} canEdit={canEdit} />
            <History lead={lead} nameOf={nameOf} />
          </>
        )}
        {tab === "details" && (
          <>
            <ValueAndStage lead={lead} canEdit={canEdit} ownerName={ownerName} meId={me?.id ?? null} onSave={save} />
            <WhoTheyAre lead={lead} canEdit={canEdit} onSave={save} />
          </>
        )}
        {tab === "files" && <Paperwork lead={lead} canEdit={canEdit} />}
      </motion.div>
    </SidePanel>
  );
}

/* ── Next step: what happens next, and on which day ───────────────────────── */

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

function dueLabel(day: string) {
  const today = isoDay(new Date());
  const diff = Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000);
  if (diff === 0) return { text: "Today", tone: "warn" as const };
  if (diff < 0) return { text: `${-diff} ${diff === -1 ? "day" : "days"} late`, tone: "bad" as const };
  if (diff === 1) return { text: "Tomorrow", tone: "calm" as const };
  return { text: `In ${diff} days`, tone: "calm" as const };
}

function NextStep({
  lead,
  canEdit,
  onSave,
}: {
  lead: Lead;
  canEdit: boolean;
  onSave: (update: LeadUpdate) => Promise<unknown>;
}) {
  const tomorrow = isoDay(new Date(Date.now() + 86_400_000));
  const [text, setText] = useState(lead.next_step ?? "");
  const [day, setDay] = useState(lead.next_step_at ?? tomorrow);
  const [busy, setBusy] = useState(false);
  const saved = (lead.next_step ?? "") === text.trim() && (lead.next_step_at ?? tomorrow) === day;
  const due = lead.next_step && lead.next_step_at ? dueLabel(lead.next_step_at) : null;

  const commit = async (update: LeadUpdate) => {
    setBusy(true);
    try {
      await onSave(update);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sheet-next" data-due={due?.tone}>
      <div className="sheet-next-head">
        <span className="sheet-next-title">Next step</span>
        {due && <span className="sheet-next-due">{due.text}</span>}
      </div>
      <div className="sheet-next-row c-field-row">
        <Field label="Next step" className="sheet-next-field">
        <input
          value={text}
          disabled={!canEdit}
          maxLength={160}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && text.trim() && !saved) {
              event.preventDefault();
              void commit({ next_step: text.trim(), next_step_at: day });
            }
          }}
        />
        </Field>
        <DateField value={day} min={isoDay(new Date())} onChange={setDay} />
      </div>
      {canEdit && (
        <div className="sheet-next-actions">
          {lead.next_step && (
            <button
              type="button"
              className="c-button quiet small"
              disabled={busy}
              onClick={() => {
                setText("");
                setDay(tomorrow);
                void commit({ next_step: null, next_step_at: null });
              }}
            >
              Done
            </button>
          )}
          <button
            type="button"
            className="c-button primary small"
            disabled={busy || saved || !text.trim()}
            onClick={() => void commit({ next_step: text.trim(), next_step_at: day })}
          >
            {busy ? "Saving…" : lead.next_step ? "Update" : "Set next step"}
          </button>
        </div>
      )}
    </section>
  );
}

/* ── Deal value and stage: one panel, split by a hairline ─────────────────── */

function ValueAndStage({
  lead,
  canEdit,
  ownerName,
  meId,
  onSave,
}: {
  lead: Lead;
  canEdit: boolean;
  ownerName: string | null;
  meId: string | null;
  onSave: (patch: LeadUpdate) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const step = PIPELINE_STEPS.indexOf(lead.stage as Stage);
  const closed = lead.stage === "won" || lead.stage === "lost";
  const current = step === -1 ? (closed ? PIPELINE_STEPS.length - 1 : 0) : step;

  const commit = async () => {
    const text = draft.trim().replace(",", ".");
    if (text && (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) > 9_999_999_999.99)) {
      setError("Enter a non-negative amount with up to 2 decimals, without thousands separators.");
      return;
    }
    setError("");
    await onSave({ value_estimate: text === "" ? null : Number(text) });
    setEditing(false);
  };

  const whose =
    lead.value_estimate == null
      ? "nobody has put a number on this yet"
      : lead.owner_id && lead.owner_id === meId
        ? "your estimate"
        : ownerName
          ? `${ownerName.split(" ")[0]}'s estimate`
          : "an estimate, owner unknown";

  return (
    <div className="flex flex-wrap items-stretch overflow-hidden rounded-panel-inner border border-border bg-panel">
      <div className="min-w-0 flex-[1_1_230px]">
        {editing ? (
          <div className="flex flex-col gap-1.5 px-4 py-3.5">
            <Field label="Deal value">
            <input
              id="deal-value"
              autoFocus
              inputMode="decimal"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") void commit();
                if (e.key === "Escape") setEditing(false);
              }}
              className="vsp-nums"
            />
            </Field>
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void commit()}
                className="c-button primary small"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="c-button quiet small"
              >
                Cancel
              </button>
              <span className="text-[11px] text-caption">Leave it empty to unset it.</span>
            </span>
            {error && (
              <span role="alert" className="text-[11px] text-bad-ink">
                {error}
              </span>
            )}
          </div>
        ) : (
          <button
            type="button"
            disabled={!canEdit}
            onClick={() => {
              setDraft(lead.value_estimate == null ? "" : String(lead.value_estimate));
              setEditing(true);
            }}
            className="vsp-field flex w-full flex-col gap-0.5 px-4 py-3.5 text-left disabled:cursor-default"
          >
            <span className="flex w-full items-center gap-2">
              <span className="text-[12px] text-body-quiet">Deal value</span>
              {canEdit && (
                <span aria-hidden="true" className="vsp-pen ml-auto flex text-disabled">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                  </svg>
                </span>
              )}
            </span>
            <span
              className="text-[26px] font-bold tracking-normal vsp-nums"
              style={{
                color: lead.value_estimate == null ? "var(--vsp-caption)" : "var(--vsp-ink)",
              }}
            >
              {lead.value_estimate == null ? "Not valued" : euro(lead.value_estimate)}
            </span>
            <span className="text-[11px] text-caption">{whose}</span>
          </button>
        )}
      </div>

      <div className="flex min-w-0 flex-[1_1_250px] flex-col gap-0.5 border-l border-hairline px-4 py-3.5">
        <span className="flex items-baseline gap-2">
          <span className="text-[12px] text-body-quiet">Stage</span>
          <span className="ml-auto text-[12px] font-semibold text-ink vsp-nums">
            {closed ? STAGE_META[lead.stage as Stage].short : `${current + 1} of 5`}
          </span>
        </span>
        <span
          role="group"
          aria-label="Move this lead to another stage"
          className="flex items-center gap-1.5"
        >
          {PIPELINE_STEPS.map((stepValue, index) => (
            <button
              key={stepValue}
              type="button"
              aria-label={STAGE_META[stepValue].short}
              title={STAGE_META[stepValue].short}
              disabled={!canEdit}
              onClick={() => void onSave({ stage: stepValue })}
              className="flex min-w-0 flex-1 items-center py-[11px] disabled:cursor-default"
            >
              <span
                aria-hidden="true"
                className="block h-1.5 w-full rounded-[3px]"
                style={{
                  background:
                    lead.stage === "won"
                      ? "var(--vsp-good-ink)"
                      : index < current
                        ? "var(--vsp-stage-bar)"
                        : index === current && !closed
                          ? "var(--vsp-stage-closing)"
                          : "var(--vsp-hairline)",
                }}
              />
            </button>
          ))}
        </span>
        <span className="text-[12px] leading-[1.5] text-body">
          {STAGE_META[lead.stage as Stage]?.meaning}
        </span>
        {/* Not on the canvas, but nothing else in this product can close a deal. */}
        <span className="flex gap-1.5 pt-2">
          {(["won", "lost"] as const).map((outcome) => {
            const on = lead.stage === outcome;
            const good = outcome === "won";
            return (
              <button
                key={outcome}
                type="button"
                disabled={!canEdit}
                aria-pressed={on}
                onClick={() => void onSave({ stage: on ? ("proposal" as Stage) : outcome })}
                className="outcome-btn"
                data-tone={good ? "good" : "bad"}
              >
                {on ? `Marked ${outcome}` : `Mark ${outcome}`}
              </button>
            );
          })}
        </span>
      </div>
    </div>
  );
}

/* ── Log what just happened ───────────────────────────────────────────────── */

function LogSomething({ lead, canEdit }: { lead: Lead; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const { data: me } = useCurrentUser();
  const [kind, setKind] = useState<Channel>("call");
  const still = useReducedMotion() ?? false;
  const [body, setBody] = useState("");

  const log = useMutation({
    mutationFn: async () => {
      if (!me) throw new Error("Not signed in");
      const { error } = await supabase.from("activities").insert({
        lead_id: lead.id,
        user_id: me.id,
        channel: kind,
        direction: "outbound",
        body: body || null,
      });
      if (error) throw error;
      const { error: touchError } = await supabase
        .from("leads")
        .update({ last_touch_at: new Date().toISOString() })
        .eq("id", lead.id);
      if (touchError)
        throw new Error("Activity saved, but the last-contact date could not be updated.");
    },
    onSuccess: () => {
      setBody("");
      toast.success("Logged");
      queryClient.invalidateQueries({ queryKey: ["activities", lead.id] });
      queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="flex flex-col overflow-hidden rounded-panel border border-border bg-panel">
      <span className="px-4 pb-[11px] pt-[13px] text-[13px] font-semibold tracking-normal">
        Log what just happened
      </span>
      <div className="flex flex-col gap-[11px] px-4 pb-3.5">
        <LayoutGroup id={`log-${lead.id}`}>
        <div role="group" aria-label="Kind of contact" className="log-chips">
          {KIND_ORDER.map((option) => {
            const on = kind === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={on}
                onClick={() => setKind(option.value)}
                className="log-chip"
              >
                {on && (
                  <motion.span
                    layoutId="log-chip-fill"
                    className="log-chip-fill"
                    aria-hidden="true"
                    transition={still ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38, mass: 0.7 }}
                  />
                )}
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="log-chip-icon"
                >
                  <path d={KIND_ICON[option.value]} />
                </svg>
                <span className="log-chip-text">{option.value === "ads" ? "Ads or inbound" : option.label}</span>
              </button>
            );
          })}
        </div>
        </LayoutGroup>
        <Field label="What happened" hint={PLACEHOLDER[kind]}>
          <textarea
            id="log-note"
            rows={2}
            value={body}
            disabled={!canEdit}
            onChange={(e) => setBody(e.target.value)}
          />
        </Field>
        <span className="flex flex-wrap items-center gap-[11px]">
          <button
            type="button"
            disabled={!canEdit || log.isPending}
            onClick={() => log.mutate()}
            className="c-button primary"
            aria-busy={log.isPending || undefined}
          >
            {log.isPending ? "Logging…" : "Log it"}
          </button>
          <span className="text-[11px] text-caption">
            Logging a contact sets the last touch to today, which is what takes this lead off the
            follow-up list.
          </span>
        </span>
      </div>
    </div>
  );
}

/* ── Who they are ─────────────────────────────────────────────────────────── */

function WhoTheyAre({
  lead,
  canEdit,
  onSave,
}: {
  lead: Lead;
  canEdit: boolean;
  onSave: (patch: LeadUpdate) => Promise<unknown>;
}) {
  const web = (url: string | null) => (url ? (/^https?:\/\//i.test(url) ? url : `https://${url}`) : undefined);
  const fields: {
    label: string;
    value: string | null;
    column: keyof LeadUpdate;
    icon: ReactNode;
    tone: string;
    href?: string | undefined;
    options?: readonly { value: string; label: string }[] | undefined;
  }[] = [
    { label: "Company", value: lead.company, column: "company", icon: <Building size={15} />, tone: "brand" },
    { label: "Contact", value: lead.contact_name, column: "contact_name", icon: <Users size={15} />, tone: "violet" },
    { label: "Email", value: lead.email, column: "email", icon: <Mail size={15} />, tone: "blue", href: lead.email ? `mailto:${lead.email}` : undefined },
    { label: "Phone", value: lead.phone, column: "phone", icon: <Phone size={15} />, tone: "green", href: lead.phone ? `tel:${lead.phone.replace(/\s+/g, "")}` : undefined },
    { label: "Job title", value: lead.job_title, column: "job_title", icon: <Tag size={15} />, tone: "violet" },
    { label: "LinkedIn", value: lead.linkedin_url, column: "linkedin_url", icon: <PlatformMark name="LinkedIn" size={15} />, tone: "brand", href: web(lead.linkedin_url) },
    { label: "Website", value: lead.website, column: "website", icon: <Globe size={15} />, tone: "teal", href: web(lead.website) },
    { label: "City", value: lead.city, column: "city", icon: <MapPin size={15} />, tone: "amber" },
    { label: "Country", value: lead.country, column: "country", icon: <Flag size={15} />, tone: "red" },
    { label: "Channel", value: lead.source, column: "source", icon: <ChannelGlyph source={lead.source} size={14} />, tone: "brand", options: SOURCES },
    { label: "Campaign", value: lead.campaign, column: "campaign", icon: <Megaphone size={15} />, tone: "violet" },
  ];
  const filled = fields.filter((field) => field.value).length;

  return (
    <div className="overflow-hidden rounded-panel border border-border bg-panel">
      <span className="who-head">
        <span>Who they are</span>
        <span className="who-meter" title={`${filled} of ${fields.length} filled`}>
          <span className="vsp-nums">{`${filled} of ${fields.length} filled`}</span>
          <i style={{ "--fill": `${(filled / fields.length) * 100}%` } as React.CSSProperties} />
        </span>
      </span>
      <div className="who-grid">
        {fields.map((field) => (
          <EditableCell
            key={field.label}
            label={field.label}
            value={field.value}
            icon={field.icon}
            tone={field.tone}
            href={field.href}
            canEdit={canEdit}
            options={field.options}
            mark={field.column === "source" ? (value) => <ChannelIcon source={value} size={14} /> : undefined}
            onSave={(next) =>
              // A lead always has a company name; clearing it would be refused, so an empty edit keeps the old one.
              field.column === "company" && next.trim() === ""
                ? Promise.resolve()
                : onSave({ [field.column]: next === "" ? null : next } as LeadUpdate)
            }
          />
        ))}
      </div>
      {/*
       * Not a field on the canvas, but the column exists and both the import
       * and the website form write into it, so it has to be readable.
       */}
      <Notes lead={lead} canEdit={canEdit} onSave={onSave} />
    </div>
  );
}

function Notes({
  lead,
  canEdit,
  onSave,
}: {
  lead: Lead;
  canEdit: boolean;
  onSave: (patch: LeadUpdate) => Promise<unknown>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? lead.notes ?? "";
  return (
    <div className="flex flex-col gap-1.5 px-4 py-3">
      <Field label="Anything else worth knowing" optional>
      <textarea
        id={`notes-${lead.id}`}
        rows={2}
        value={value}
        disabled={!canEdit}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft != null && draft !== (lead.notes ?? "")) {
            void onSave({ notes: draft || null });
          }
          setDraft(null);
        }}
      />
      </Field>
    </div>
  );
}

function EditableCell({
  label,
  value,
  icon,
  tone,
  href,
  canEdit,
  options,
  mark,
  onSave,
}: {
  mark?: ((value: string) => ReactNode) | undefined;
  label: string;
  value: string | null;
  icon: ReactNode;
  tone: string;
  href?: string | undefined;
  canEdit: boolean;
  options?: readonly { value: string; label: string }[] | undefined;
  onSave: (value: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const shown = options ? labelFor(options, value) : (value ?? "");
  const id = `f-${label.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className="who-cell" data-tone={tone} data-editing={editing || undefined}>
      <span className="who-icon" aria-hidden="true">
        {icon}
      </span>
      {options && canEdit ? (
        <FilterPill
          className="who-pick"
          value={null}
          content={
            <span className="who-main">
              <span className="who-label">{label}</span>
              <span className="who-value" data-empty={!value || undefined}>
                {value ? shown : "Add"}
              </span>
            </span>
          }
        >
          {(close) =>
            options.map((option) => (
              <MenuItem
                key={option.value}
                selected={option.value === value}
                icon={mark?.(option.value)}
                onSelect={() => {
                  close();
                  if (option.value !== value) void onSave(option.value);
                }}
              >
                {option.label}
              </MenuItem>
            ))
          }
        </FilterPill>
      ) : editing ? (
        <span className="who-main">
          <label htmlFor={id} className="who-label">
            {label}
          </label>
          <input
              id={id}
              ref={input}
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") input.current?.blur();
                if (e.key === "Escape") setEditing(false);
              }}
              onBlur={() => {
                if (draft !== (value ?? "")) void onSave(draft);
                setEditing(false);
              }}
              className="who-input"
            />
        </span>
      ) : (
        <button
          type="button"
          className="who-main"
          disabled={!canEdit}
          onClick={() => {
            setDraft(value ?? "");
            setEditing(true);
          }}
        >
          <span className="who-label">
            {label}
            {canEdit && <Pencil size={11} aria-hidden="true" className="who-pen" />}
          </span>
          <span translate={options || !value ? undefined : "no"} className="who-value" data-empty={!value || undefined}>
            {value ? shown : canEdit ? "Add" : "—"}
          </span>
        </button>
      )}
      {href && !editing && (
        <a
          className="who-go"
          href={href}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel="noreferrer"
          aria-label={`Open ${label}`}
          title={`Open ${label}`}
        >
          <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      )}
    </div>
  );
}

/* ── Quotes and contracts ─────────────────────────────────────────────────── */

function Paperwork({ lead, canEdit }: { lead: Lead; canEdit: boolean }) {
  // The canvas writes each file as "uploaded by Tanguy, 3 days ago, 412 kB".
  // It is always you: `lead-documents` only lets you read what you uploaded.
  // See the note in src/routes/_authenticated/documents.tsx.
  const { data: signedIn } = useCurrentUser();
  const filedBy = signedIn?.fullName?.split(" ")[0] ?? signedIn?.email?.split("@")[0] ?? null;
  const queryClient = useQueryClient();
  const picker = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<DocumentKind>("quote");
  const queryKey = ["lead-documents", lead.id];
  const { data: documents = [], isPending } = useQuery({
    queryKey,
    queryFn: () => listLeadDocuments(lead.id),
  });

  const upload = useMutation({
    mutationFn: (file: File) => uploadLeadDocument(lead.id, kind, file),
    onSuccess: async () => {
      if (picker.current) picker.current.value = "";
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: ["document-library"] }),
      ]);
      toast.success("Document uploaded");
    },
    onError: () => toast.error("Upload failed. PDF, Word or an image, up to 20 MB."),
  });

  return (
    <div className="flex flex-col overflow-hidden rounded-panel border border-border bg-panel">
      <span className="flex items-baseline gap-2.5 border-b border-hairline px-4 pb-[11px] pt-[13px]">
        <span className="text-[13px] font-semibold tracking-normal">Quotes and contracts</span>
        <span className="ml-auto text-[12px] text-caption vsp-nums">
          {isPending ? "…" : `${documents.length} ${documents.length === 1 ? "file" : "files"}`}
        </span>
      </span>
      {documents.map((document) => {
        const skin =
          document.category === "contract"
            ? { bg: "var(--vsp-good-bg)", ink: "var(--vsp-good-ink)" }
            : { bg: "var(--vsp-accent-tint)", ink: "var(--vsp-accent-ink)" };
        return (
          <button
            key={document.id}
            type="button"
            onClick={async () => {
              const result = await openLeadDocument(document.path);
              if (!result.ok)
                toast.error(
                  result.reason === "popup_blocked"
                    ? "Allow pop-ups to open the document."
                    : "Could not open document.",
                );
            }}
            className="vsp-field flex items-center gap-[11px] border-b border-hairline px-4 py-[11px] text-left"
          >
            <span
              aria-hidden="true"
              className="flex size-[30px] shrink-0 items-center justify-center rounded-control"
              style={{ background: skin.bg, color: skin.ink }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span translate="no" className="truncate text-[13px] font-semibold text-ink">
                {documentTitle(document.name)}
              </span>
              <span className="text-[11px] text-caption">
                {[
                  filedBy ? `uploaded by ${filedBy}` : null,
                  document.created_at ? lastTouch(document.created_at).text.toLowerCase() : null,
                  documentSize(document.metadata?.["size"] as number | undefined),
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </span>
            <span
              className="shrink-0 rounded-chip px-[9px] py-0.5 text-[11px] font-semibold"
              style={{ background: skin.bg, color: skin.ink }}
            >
              {document.category === "contract" ? "Contract" : "Quote"}
            </span>
          </button>
        );
      })}
      <span className="sheet-upload">
        <Segmented<DocumentKind>
          label="What kind of document"
          value={kind}
          onChange={setKind}
          options={[
            { value: "quote", label: "Quote" },
            { value: "contract", label: "Contract" },
          ]}
        />
        <input
          ref={picker}
          type="file"
          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
          className="sr-only"
          id={`upload-${lead.id}`}
          disabled={!canEdit || upload.isPending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload.mutate(file);
          }}
        />
        <label
          htmlFor={`upload-${lead.id}`}
          className="c-button primary"
          aria-disabled={!canEdit}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 19V7M7 12l5-5 5 5" />
            <path d="M4 21h16" />
          </svg>
          {upload.isPending ? "Uploading…" : "Upload a file"}
        </label>
        <span className="sheet-upload-note">PDF or Word. It shows up on the Documents page too.</span>
      </span>
    </div>
  );
}

/* ── Everything that happened ─────────────────────────────────────────────── */

function History({ lead, nameOf }: { lead: Lead; nameOf: (id: string | null) => string | null }) {
  const [all, setAll] = useState(false);
  const { data: activities = [] } = useQuery({
    queryKey: ["activities", lead.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activities")
        .select("*")
        .eq("lead_id", lead.id)
        .order("occurred_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const shown = all ? activities : activities.slice(0, 5);
  const rest = activities.length - shown.length;
  const oldest = activities[activities.length - 1]?.occurred_at;

  return (
    <div className="flex flex-col overflow-hidden rounded-panel border border-border bg-panel">
      <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 border-b border-hairline px-4 pb-[11px] pt-[13px]">
        <span className="text-[13px] font-semibold tracking-normal">Everything that happened</span>
        <span className="ml-auto text-[12px] text-caption">
          {activities.length === 0
            ? "nothing logged yet"
            : `${activities.length} ${activities.length === 1 ? "contact" : "contacts"}${
                oldest
                  ? ` since ${new Date(oldest).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                    })}`
                  : ""
              }`}
        </span>
      </span>

      {activities.length === 0 && (
        <span className="px-4 py-4 text-[12px] leading-[1.55] text-caption">
          Your move. Log the first call, email or note above and it starts here.
        </span>
      )}

      {shown.map((activity) => {
        const skin = KIND_SKIN[activity.channel] ?? KIND_SKIN["note"]!;
        const who = nameOf(activity.user_id);
        return (
          <div
            key={activity.id}
            className="flex items-start gap-3 border-b border-hairline px-4 py-3"
          >
            <span
              aria-hidden="true"
              className="mt-px flex size-7 shrink-0 items-center justify-center rounded-[9px]"
              style={{ background: skin.bg, color: skin.ink }}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={KIND_ICON[activity.channel as Channel] ?? KIND_ICON.note} />
              </svg>
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex flex-wrap items-baseline gap-2">
                <span className="text-[13px] font-semibold text-ink">
                  {labelFor(CHANNELS, activity.channel)}
                </span>
                <span className="ml-auto text-[11px] text-caption">
                  {lastTouch(activity.occurred_at).text}
                  {who ? `, ${who.split(" ")[0]}` : ""}
                </span>
              </span>
              {activity.body && (
                <span translate="no" className="text-[12px] leading-[1.55] text-body">
                  {activity.body}
                </span>
              )}
            </span>
          </div>
        );
      })}

      {rest > 0 && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="bg-panel-quiet px-4 py-3 text-left text-[12px] font-semibold text-accent-ink"
        >
          Show the other {rest}
        </button>
      )}
    </div>
  );
}
