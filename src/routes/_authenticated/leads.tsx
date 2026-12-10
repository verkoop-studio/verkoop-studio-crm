import { createFileRoute, Link } from "@tanstack/react-router";
import { ProspectFlow } from "./prospectflow";
import { Segmented } from "@/components/sales-ui";
import { motion, useReducedMotion } from "motion/react";
import { Check, Download, Layers, Plus, Search, Upload, UserPlus, Users, X } from "@/components/kit/icons";
import { Unfold } from "@/components/kit/morph";
import { FilterPill, MenuItem, MenuLabel } from "@/components/kit/menu";
import { Select } from "@/components/kit/select";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/rare/toast";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { Checkbox } from "@/components/bencho/checkbox";
import { SidePanel } from "@/components/kit/side-panel";
import { Field } from "@/components/bencho/field";
import { usePipelineLeads } from "@/hooks/use-pipeline-leads";
import { LeadSheet } from "@/components/LeadSheet";
import { LeadCategoryFilter } from "@/components/LeadCategories";
import { matchesLeadCategory, type LeadCategoryFilterValue } from "@/lib/lead-categories";
import {
  ChannelGlyph,
  ChannelIcon,
  CompanyTile,
  LastTouch,
  OwnerAvatar,
  StageBadge,
  StageDot,
  euro,
} from "@/components/sales-ui";
import {
  PIPELINE_STEPS,
  SOURCES,
  STAGES,
  STAGE_META,
  downloadCsv,
  formatDate,
  labelFor,
  priorityLabel,
  toCsv,
  todayIso,
  type Source,
  type Stage,
} from "@/lib/sales";

const PAGE_SIZE = 25;

type Search = {
  lead?: string | undefined;
  new?: boolean | undefined;
  stage?: string | undefined;
  owner?: string | undefined;
  valued?: "no" | undefined;
  bin?: boolean | undefined;
  view?: "board" | undefined;
};

const STAGE_HINT: Record<string, string> = {
  new: "Not contacted yet",
  contacted: "First touch done",
  engaged: "They replied",
  meeting: "A meeting is set",
  proposal: "Offer sent",
  won: "Deal signed",
  lost: "Not going ahead",
};

export const Route = createFileRoute("/_authenticated/leads")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (typeof search["lead"] === "string") out.lead = search["lead"];
    if (search["new"] === true || search["new"] === "true") out.new = true;
    if (typeof search["stage"] === "string") out.stage = search["stage"];
    if (typeof search["owner"] === "string") out.owner = search["owner"];
    if (search["valued"] === "no") out.valued = "no";
    if (search["bin"] === true || search["bin"] === "true") out.bin = true;
    if (search["view"] === "board") out.view = "board";
    return out;
  },
  head: () => ({
    meta: [
      { title: "Leads | Sales" },
      {
        name: "description",
        content:
          "Every lead, with the three fields the rest of the product reads: value, owner and stage.",
      },
    ],
  }),
  component: LeadsPage,
});

/*
 * The leads table, in the shape the canvas settled on.
 *
 * Value, owner and stage are in the table rather than one level down, because
 * they are the three fields every other screen reads. A lead with no estimate
 * says "Not valued" in grey and is the same lead the dashboard leaves out of
 * the open-pipeline figure. A last touch older than a week goes red here and
 * on the board, from the same rule.
 */
function LeadsPage() {
  const { company } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const view = search.view === "board" ? "board" : "list";
  const viewTabs = (
    <header className="c-page-head">
      <h1 className="c-page-title">Leads</h1>
      <Segmented<"list" | "board">
        label="View"
        value={view}
        onChange={(next) => void navigate({ search: (prev) => ({ ...prev, view: next === "board" ? "board" : undefined }) })}
        options={[
          { value: "list", label: "List" },
          { value: "board", label: "Board" },
        ]}
      />
    </header>
  );
  const queryClient = useQueryClient();
  const { data: me } = useCurrentUser();

  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const still = useReducedMotion() ?? false;
  const [page, setPage] = useState(0);
  const [category, setCategory] = useState<LeadCategoryFilterValue>("all");

  const { data: everything = [], isPending, isError, refetch } = usePipelineLeads(true);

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

  const inBin = search.bin === true;
  const stage = search.stage ?? "all";
  const owner = search.owner ?? "all";

  const setSearch = (patch: Search) => {
    setPage(0);
    void navigate({ search: (old) => ({ ...old, ...patch }), replace: true });
  };

  /** Everything that is not in the bin, before the stage chips narrow it. */
  const live = useMemo(
    () =>
      everything.filter((lead) => {
        if (inBin ? !lead.deleted_at : Boolean(lead.deleted_at)) return false;
        if (owner === "mine" && lead.owner_id !== me?.id) return false;
        if (owner === "nobody" && lead.owner_id) return false;
        if (!["all", "mine", "nobody"].includes(owner) && lead.owner_id !== owner) return false;
        if (channel !== "all" && lead.source !== channel) return false;
        if (search.valued === "no" && lead.value_estimate != null) return false;
        if (!matchesLeadCategory(lead, category)) return false;
        const term = query.trim().toLowerCase();
        if (!term) return true;
        return [lead.company, lead.contact_name, lead.email, lead.city, lead.campaign]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));
      }),
    [everything, inBin, owner, channel, query, category, search.valued, me?.id],
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: live.length };
    for (const option of STAGES) map[option.value] = 0;
    for (const lead of live) map[lead.stage] = (map[lead.stage] ?? 0) + 1;
    return map;
  }, [live]);

  const filtered = useMemo(
    () =>
      live
        .filter((lead) => stage === "all" || lead.stage === stage)
        .sort(
          (a, b) =>
            Date.parse(b.last_touch_at ?? b.created_at) -
            Date.parse(a.last_touch_at ?? a.created_at),
        ),
    [live, stage],
  );

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const rows = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  /* Which of the four empty tables this is, and how to get out of it. */
  const emptyReason: "workspace" | "bin" | "search" | "filters" =
    everything.length === 0
      ? "workspace"
      : inBin && live.length === 0 && !query.trim()
        ? "bin"
        : query.trim()
          ? "search"
          : "filters";
  const clearNarrowing = () => {
    setQuery("");
    setChannel("all");
    setCategory("all");
    setSearch({ stage: undefined, owner: undefined, valued: undefined });
  };

  const binCount = everything.filter((lead) => lead.deleted_at).length;
  const openLead = everything.find((lead) => lead.id === search.lead) ?? null;

  // Bulk changes keep what each lead had before, so the toast can put every one of them back.
  const bulk = useMutation({
    mutationFn: async (patch: { stage?: Stage; owner_id?: string | null }) => {
      const ids = [...selected];
      const field = "stage" in patch ? "stage" : "owner_id";
      const before = ids.map((id) => {
        const lead = everything.find((l) => l.id === id);
        return { id, value: (lead?.[field as "stage" | "owner_id"] ?? null) as string | null };
      });
      const { error } = await supabase.from("leads").update(patch).in("id", ids);
      if (error) throw error;
      return { count: ids.length, field, before };
    },
    onSuccess: ({ count, field, before }) => {
      setSelected(new Set());
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      toast.success(count === 1 ? "1 lead updated" : `${count} leads updated`, {
        action: {
          label: "Undo",
          onClick: () => {
            const groups = new Map<string | null, string[]>();
            for (const { id, value } of before) groups.set(value, [...(groups.get(value) ?? []), id]);
            void Promise.all(
              [...groups].map(([value, ids]) => supabase
                  .from("leads")
                  .update(field === "stage" ? { stage: (value ?? "new") as Stage } : { owner_id: value })
                  .in("id", ids)),
            ).then((results) => {
              queryClient.invalidateQueries({ queryKey: ["leads"] });
              if (results.some((r) => r.error)) toast.error("Some leads could not be put back");
              else toast.success("Put back");
            });
          },
        },
      });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const canAssign = Boolean(me?.roles.some((role) => role === "admin" || role === "team_leader"));
  // A selection only ever holds rows you can see: changing what is shown starts it again.
  useEffect(() => {
    setSelected(new Set());
  }, [query, channel, category, search.stage, search.owner, search.valued, search.bin]);

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const exportSelected = () => {
    const chosen = filtered.filter((lead) => selected.has(lead.id));
    const list = chosen.length ? chosen : filtered;
    const headers = [
      "Company",
      "City",
      "Contact",
      "Job title",
      "Email",
      "Phone",
      "LinkedIn",
      "Website",
      "Country",
      "Via",
      "Campaign",
      "Stage",
      "Value",
      "Importance",
      "Owner",
      "Last touch",
    ];
    downloadCsv(
      `sales-leads-${todayIso()}.csv`,
      toCsv(
        headers,
        list.map((lead) => [
          lead.company,
          lead.city,
          lead.contact_name,
          lead.job_title,
          lead.email,
          lead.phone,
          lead.linkedin_url,
          lead.website,
          lead.country,
          labelFor(SOURCES, lead.source),
          lead.campaign,
          STAGE_META[lead.stage as Stage].short,
          lead.value_estimate ?? "",
          priorityLabel(lead.priority),
          nameOf(lead.owner_id) ?? "",
          lead.last_touch_at ? formatDate(lead.last_touch_at) : "",
        ]),
      ),
    );
    toast.success(`${list.length} leads exported`);
  };

  const stageTabs = [
    { value: "all", label: inBin ? "Everything in the bin" : "All open and closed" },
    ...STAGES.map((option) => ({ value: option.value, label: STAGE_META[option.value].short })),
  ];

  if (view === "board") {
    return (
      <div className="c-page-stack">
        {viewTabs}
        <ProspectFlow company={company} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/*
       * The canvas gives this screen no visible title — it opens straight on
       * its controls — but a page still needs a heading to be navigable by
       * anything other than sight. Hidden, so the drawing is unchanged and
       * the document still has a top to it.
       */}
      {viewTabs}
      {/* Toolbar */}
      <div className="c-toolbar">
        <label className="c-search">
          <Search size={15} aria-hidden="true" />
          <input
            id="lead-search"
            type="search"
            aria-label="Search leads"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Company, contact or email"
          />
        </label>

        <FilterPill
          label="Owner"
          value={
            owner === "all"
              ? "Everyone"
              : owner === "mine"
                ? "Me"
                : owner === "nobody"
                  ? "Nobody yet"
                  : (profiles.find((p) => p.id === owner)?.full_name ?? "Someone")
          }
        >
          {(close) => {
            const pick = (value: string) => {
              setSearch({ owner: value });
              close();
            };
            return (
              <>
                <MenuItem selected={owner === "all"} icon={<Users size={14} />} onSelect={() => pick("all")}>
                  Everyone
                </MenuItem>
                {me && (
                  <MenuItem
                    selected={owner === "mine"}
                    icon={<OwnerAvatar id={me.id} name={me.fullName ?? me.email} size={20} />}
                    onSelect={() => pick("mine")}
                  >
                    Me
                  </MenuItem>
                )}
                <MenuItem
                  selected={owner === "nobody"}
                  icon={<OwnerAvatar id={null} name={null} size={18} />}
                  onSelect={() => pick("nobody")}
                >
                  Nobody yet
                </MenuItem>
                {profiles.some((p) => p.id !== me?.id) && <MenuLabel>Team</MenuLabel>}
                {profiles
                  .filter((p) => p.id !== me?.id)
                  .map((p) => (
                    <MenuItem
                      key={p.id}
                      selected={owner === p.id}
                      icon={<OwnerAvatar id={p.id} name={p.full_name ?? p.email} size={20} />}
                      onSelect={() => pick(p.id)}
                    >
                      <span translate="no">{p.full_name ?? p.email}</span>
                    </MenuItem>
                  ))}
              </>
            );
          }}
        </FilterPill>

        <FilterPill
          label="Channel"
          value={channel === "all" ? "All" : (SOURCES.find((s) => s.value === channel)?.label ?? channel)}
        >
          {(close) => (
            <>
              <MenuItem
                selected={channel === "all"}
                onSelect={() => {
                  setChannel("all");
                  setPage(0);
                  close();
                }}
              >
                All channels
              </MenuItem>
              {SOURCES.map((source) => (
                <MenuItem
                  key={source.value}
                  selected={channel === source.value}
                  icon={<ChannelGlyph source={source.value} size={13} />}
                  onSelect={() => {
                    setChannel(source.value);
                    setPage(0);
                    close();
                  }}
                >
                  {source.label}
                </MenuItem>
              ))}
            </>
          )}
        </FilterPill>

        <div className="c-toolbar-end">
          <Link to="/import" className="c-button">
            <Upload size={15} aria-hidden="true" />
            Import a list
          </Link>
          <button type="button" className="c-button primary" onClick={() => setSearch({ new: true })}>
            <Plus size={15} aria-hidden="true" />
            New lead
          </button>
        </div>
      </div>

      {/* Stage tabs, with the count each one holds */}
      <StageTabs
        tabs={stageTabs.map((tab) => ({ ...tab, count: counts[tab.value] ?? 0 }))}
        value={stage}
        onChange={(value) => setSearch({ stage: value === "all" ? undefined : value })}
      />

      <LeadCategoryFilter
        companyId={company.id}
        leads={everything.filter((lead) => (inBin ? lead.deleted_at : !lead.deleted_at))}
        value={category}
        onChange={(value) => {
          setCategory(value);
          setPage(0);
        }}
      />

      {/* The table */}
      <div className="flex flex-col overflow-hidden rounded-panel border border-border bg-panel">
        <Unfold open={selected.size > 0}>
          <div className="leads-bulk" role="toolbar" aria-label="Selected leads">
            <span className="leads-bulk-count">
              <span className="leads-bulk-tick" aria-hidden="true">
                <Check size={12} />
              </span>
              <motion.b key={selected.size} initial={still ? false : { y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="vsp-nums">
                {selected.size}
              </motion.b>
              <span>selected</span>
            </span>
            {selected.size < filtered.length && (
              <button type="button" className="leads-bulk-link" onClick={() => setSelected(new Set(filtered.map((lead) => lead.id)))}>
                Select all {filtered.length}
              </button>
            )}
            <span className="leads-bulk-rule" aria-hidden="true" />
            <FilterPill icon={<Layers size={14} />} value="Move stage" className="leads-bulk-pill">
              {(close) => (
                <>
                  <MenuLabel>Move {selected.size} to</MenuLabel>
                  {STAGES.map((option) => (
                    <MenuItem
                      key={option.value}
                      icon={<span className={`leads-bulk-dot ${option.value}`} />}
                      hint={STAGE_HINT[option.value]}
                      disabled={bulk.isPending}
                      onSelect={() => {
                        close();
                        bulk.mutate({ stage: option.value as Stage });
                      }}
                    >
                      <StageBadge stage={option.value} />
                    </MenuItem>
                  ))}
                </>
              )}
            </FilterPill>
            {canAssign && (
              <FilterPill icon={<UserPlus size={14} />} value="Assign owner" className="leads-bulk-pill">
                {(close) => (
                  <>
                    <MenuLabel>Give {selected.size} to</MenuLabel>
                    {profiles.map((p) => (
                      <MenuItem
                        key={p.id}
                        icon={<OwnerAvatar id={p.id} name={p.full_name ?? p.email} size={20} />}
                        hint={p.id === me?.id ? "You" : undefined}
                        disabled={bulk.isPending}
                        onSelect={() => {
                          close();
                          bulk.mutate({ owner_id: p.id });
                        }}
                      >
                        <span translate="no">{p.full_name ?? p.email}</span>
                      </MenuItem>
                    ))}
                    <MenuItem
                      icon={<OwnerAvatar id={null} name={null} size={18} />}
                      disabled={bulk.isPending}
                      onSelect={() => {
                        close();
                        bulk.mutate({ owner_id: null });
                      }}
                    >
                      Nobody yet
                    </MenuItem>
                  </>
                )}
              </FilterPill>
            )}
            <span className="leads-bulk-end">
              <button type="button" className="c-button" onClick={exportSelected}>
                <Download size={14} aria-hidden="true" />
                Export {selected.size}
              </button>
              <button type="button" className="c-icon-button" aria-label="Clear the selection" title="Clear" onClick={() => setSelected(new Set())}>
                <X size={15} aria-hidden="true" />
              </button>
            </span>
          </div>
        </Unfold>

        {/*
         * A phone gets the same seven facts as a card, not a seven-column
         * table squeezed into 375px. Same order, same rules: the value is
         * muted when there is none, the last touch is red when it is stale.
         */}
        <div className="flex flex-col md:hidden">
          {rows.map((lead) => {
            const on = selected.has(lead.id);
            return (
              <div
                key={lead.id}
                className="flex flex-col gap-2.5 border-b border-hairline px-4 py-3.5 last:border-b-0"
                style={{ background: on ? "var(--vsp-accent-tint-quiet)" : "transparent" }}
              >
                <span className="flex items-start gap-3">
                  <Checkbox className="leads-tick mt-1" checked={on} onChange={() => toggle(lead.id)}>
                    <span className="sr-only">Select {lead.company}</span>
                  </Checkbox>
                  <button
                    type="button"
                    onClick={() => setSearch({ lead: lead.id })}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                  >
                    <CompanyTile company={lead.company} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span translate="no" className="truncate text-[14px] font-semibold text-ink">
                        {lead.company}
                        {lead.flagged && <span className="lead-star" role="img" aria-label="Starred">★</span>}
                      </span>
                      <span translate="no" className="truncate text-[12px] text-caption">
                        {[lead.city, lead.contact_name].filter(Boolean).join(" · ") || "—"}
                      </span>
                    </span>
                    <ChannelIcon source={lead.source} />
                  </button>
                </span>
                <span className="flex flex-wrap items-center gap-2.5 pl-7">
                  <StageBadge stage={lead.stage} />
                  <span
                    className="text-[13px] vsp-nums"
                    style={{
                      color: lead.value_estimate == null ? "var(--vsp-caption)" : "var(--vsp-ink)",
                      fontWeight: lead.value_estimate == null ? 400 : 600,
                    }}
                  >
                    {lead.value_estimate == null ? "Not valued" : euro(lead.value_estimate)}
                  </span>
                  <span className="ml-auto flex items-center gap-2.5">
                    <LastTouch at={lead.last_touch_at ?? lead.created_at} />
                    <OwnerAvatar id={lead.owner_id} name={nameOf(lead.owner_id)} size={22} />
                  </span>
                </span>
              </div>
            );
          })}

          {isPending && (
            <span role="status" aria-label="Loading leads" className="sk-cards">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="sk-company">
                  <span className="sk sk-tile" style={{ animationDelay: `${i * 60}ms` }} />
                  <span className="sk sk-line" style={{ width: `${120 + ((i * 41) % 70)}px`, animationDelay: `${i * 60}ms` }} />
                </span>
              ))}
            </span>
          )}
          {isError && (
            <span role="alert" className="px-4 py-8 text-[13px]">
              Could not load leads.{" "}
              <button type="button" className="font-semibold text-link" onClick={() => refetch()}>
                Retry
              </button>
            </span>
          )}
          {!isPending && !isError && rows.length === 0 && (
            <span className="block px-4 py-10 text-center">
              <NothingHere reason={emptyReason} term={query.trim()} onClear={clearNarrowing} />
            </span>
          )}
        </div>

        <div className="c-table-wrap hidden md:block">
          <table className="c-table leads-table">
            <thead>
              <tr>
                <th scope="col" className="leads-check">
                  <Checkbox
                    className="leads-tick"
                    checked={rows.length > 0 && rows.every((lead) => selected.has(lead.id))}
                    mixed={selected.size > 0 && !rows.every((lead) => selected.has(lead.id))}
                    onChange={(all) => setSelected(all ? new Set(rows.map((l) => l.id)) : new Set())}
                  >
                    <span className="sr-only">Select all</span>
                  </Checkbox>
                </th>
                <Th>Company</Th>
                <Th>Contact</Th>
                <Th className="w-[52px]">Via</Th>
                <Th>Stage</Th>
                <Th align="right">Value</Th>
                <Th>Last touch</Th>
                <Th align="right">
                  Owner
                </Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((lead) => {
                const on = selected.has(lead.id);
                return (
                  <tr
                    key={lead.id}
                    className="leads-row"
                    data-selected={on || undefined}
                    onClick={() => setSearch({ lead: lead.id })}
                  >
                    <td
                      className="leads-check"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Checkbox className="leads-tick" checked={on} onChange={() => toggle(lead.id)}>
                        <span className="sr-only">Select {lead.company}</span>
                      </Checkbox>
                    </td>
                    <td >
                      {/*
                       * The cap is what makes `truncate` mean anything here. A
                       * table lays its columns out to fit their contents, so
                       * without a ceiling one long name — and this country is
                       * full of them — widened the whole column until the
                       * table scrolled sideways on a 1400px screen and the
                       * value column fell off the end. Capping the content,
                       * not the cell, works in both table and card layouts.
                       */}
                      <span className="flex max-w-[280px] items-center gap-2.5">
                        <CompanyTile company={lead.company} />
                        <span className="flex min-w-0 flex-col">
                          <span
                            translate="no"
                            title={lead.company}
                            className="truncate text-[13px] font-semibold text-ink"
                          >
                            {lead.company}
                            {lead.flagged && <span className="lead-star" role="img" aria-label="Starred">★</span>}
                          </span>
                          <span translate="no" className="truncate text-[11px] text-caption">
                            {lead.city ?? "—"}
                          </span>
                        </span>
                      </span>
                    </td>
                    <td >
                      <span
                        translate="no"
                        title={lead.contact_name ?? undefined}
                        className="block max-w-[220px] truncate text-[13px] text-ink"
                      >
                        {lead.contact_name ?? "—"}
                      </span>
                    </td>
                    <td >
                      <ChannelIcon source={lead.source} />
                    </td>
                    <td >
                      <StageBadge stage={lead.stage} />
                    </td>
                    <td className="num">
                      <span
                        className="text-[13px]"
                        style={{
                          color:
                            lead.value_estimate == null ? "var(--vsp-caption)" : "var(--vsp-ink)",
                          fontWeight: lead.value_estimate == null ? 400 : 600,
                        }}
                      >
                        {lead.value_estimate == null ? "Not valued" : euro(lead.value_estimate)}
                      </span>
                    </td>
                    <td >
                      <LastTouch at={lead.last_touch_at ?? lead.created_at} />
                    </td>
                    <td
                      className="num"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="vsp-act inline-flex gap-1">
                          <button
                            type="button"
                            aria-label={`Log a call with ${lead.company}`}
                            title="Log a call"
                            onClick={() => setSearch({ lead: lead.id })}
                            className="c-icon-button row-act"
                          >
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            aria-label={`Open ${lead.company}`}
                            title="Open the lead"
                            onClick={() => setSearch({ lead: lead.id })}
                            className="c-icon-button row-act"
                          >
                            <svg
                              width="13"
                              height="13"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M5 12h13M13 6l6 6-6 6" />
                            </svg>
                          </button>
                        </span>
                        <OwnerAvatar id={lead.owner_id} name={nameOf(lead.owner_id)} />
                      </span>
                    </td>
                  </tr>
                );
              })}

              {isPending &&
                [0, 1, 2, 3, 4, 5].map((i) => (
                  <tr key={i} className="sk-row" aria-hidden={i > 0 || undefined}>
                    <td className="leads-check">
                      <span className="sk sk-box" />
                    </td>
                    <td>
                      <span className="sk-company">
                        <span className="sk sk-tile" style={{ animationDelay: `${i * 60}ms` }} />
                        <span className="sk sk-line" style={{ width: `${110 + ((i * 37) % 60)}px`, animationDelay: `${i * 60}ms` }} />
                      </span>
                    </td>
                    <td>
                      <span className="sk sk-line" style={{ width: "90px", animationDelay: `${i * 60}ms` }} />
                    </td>
                    <td>
                      <span className="sk sk-tile" />
                    </td>
                    <td>
                      <span className="sk sk-line" style={{ width: "64px" }} />
                    </td>
                    <td className="num">
                      <span className="sk sk-line" style={{ width: "54px", marginLeft: "auto" }} />
                    </td>
                    <td>
                      <span className="sk sk-line" style={{ width: "70px" }} />
                    </td>
                    <td className="num">
                      <span className="sk sk-avatar" />
                    </td>
                  </tr>
                ))}
              {isError && (
                <tr>
                  <td colSpan={8} role="alert" className="px-[18px] py-8 text-[13px]">
                    Could not load leads.{" "}
                    <button
                      type="button"
                      className="font-semibold text-link"
                      onClick={() => refetch()}
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              )}
              {!isPending && !isError && rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-[18px] py-10 text-center">
                    <NothingHere
                      reason={emptyReason}
                      term={query.trim()}
                      onClear={clearNarrowing}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-hairline bg-sunken px-[18px] py-3">
          <span className="text-[12px] text-body-quiet">
            {`Showing ${rows.length} of ${filtered.length} ${
              stage === "all" ? "leads" : `in ${STAGE_META[stage as Stage]?.short ?? stage}`
            }, newest touch first`}
          </span>
          <span className="ml-auto flex items-center gap-[7px]">
            <button
              type="button"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
              className="rounded-[7px] border border-border bg-panel px-3 py-[7px] text-[12px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-disabled"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={current >= pages - 1}
              onClick={() => setPage(current + 1)}
              className="rounded-[7px] border border-border bg-panel px-3 py-[7px] text-[12px] font-semibold text-ink disabled:cursor-not-allowed disabled:text-disabled"
            >
              Next
            </button>
          </span>
        </div>
      </div>

      <span className="flex flex-wrap items-center gap-2 text-[11px] leading-[1.6] text-caption">
        A lead with no estimated value is not counted in the open pipeline figure on the dashboard.
        Value, owner and stage are the three fields the rest of the product reads, so they sit in
        the table rather than one level down.
        {binCount > 0 && (
          <button
            type="button"
            onClick={() => setSearch({ bin: inBin ? undefined : true, stage: undefined })}
            className="font-semibold text-accent-ink underline"
          >
            {inBin ? "Back to the live leads" : `The bin holds ${binCount}`}
          </button>
        )}
      </span>

      {openLead && (
        <LeadSheet
          key={openLead.id}
          lead={openLead}
          profiles={profiles}
          onClose={() => setSearch({ lead: undefined })}
        />
      )}

      {search.new && <NewLead onClose={() => setSearch({ new: undefined })} />}
    </div>
  );
}

/*
 * An empty table has three different reasons behind it, and saying "nothing
 * matches these filters" when the cause is a typo in the search box sends
 * people to the wrong control. So name the reason, and put the way out of it
 * in the same sentence.
 */
function NothingHere({
  reason,
  term,
  onClear,
}: {
  reason: "workspace" | "bin" | "search" | "filters";
  term: string;
  onClear: () => void;
}) {
  if (reason === "workspace")
    return (
      <span className="text-[13px] text-body-quiet">
        Your move: no leads yet. Import a list or add the first one.
      </span>
    );
  if (reason === "bin")
    return <span className="text-[13px] text-body-quiet">The bin is empty.</span>;
  return (
    <span className="flex flex-wrap items-center justify-center gap-2 text-[13px] text-body-quiet">
      {reason === "search" ? (
        <span>{`Nothing matches ${term}.`}</span>
      ) : (
        <span>Nothing matches these filters.</span>
      )}
      <button type="button" onClick={onClear} className="font-semibold text-accent-ink underline">
        {reason === "search" ? "Clear the search" : "Clear the filters"}
      </button>
    </span>
  );
}

function Th({
  children,
  align = "left",
  className = "",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  return (
    <th
      scope="col"
      className={className}
      style={{ textAlign: align }}
    >
      {children}
    </th>
  );
}

/* ── New lead ─────────────────────────────────────────────────────────────── */

const EMPTY = {
  company: "",
  contact_name: "",
  job_title: "",
  email: "",
  phone: "",
  city: "",
  campaign: "",
  source: "email" as Source,
  stage: "new" as Stage,
};

function NewLead({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: me } = useCurrentUser();
  const [form, setForm] = useState(EMPTY);
  const create = useMutation({
    mutationFn: async () => {
      if (!me) throw new Error("Not signed in");
      const { error } = await supabase.from("leads").insert({
        company: form.company,
        contact_name: form.contact_name || null,
        job_title: form.job_title || null,
        email: form.email || null,
        phone: form.phone || null,
        city: form.city || null,
        campaign: form.campaign || null,
        source: form.source,
        stage: form.stage,
        owner_id: me.id,
        created_by: me.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Lead added");
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      onClose();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const ready = form.company.trim().length > 0;
  return (
    <SidePanel
      open
      onClose={onClose}
      title="New lead"
      sub="A company from any channel. You become the owner."
      foot={
        <>
          <button type="button" className="c-button quiet" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="new-lead" className="c-button primary" disabled={!ready || create.isPending}>
            {create.isPending ? "Saving…" : "Save lead"}
          </button>
        </>
      }
    >
      <form
        id="new-lead"
        className="new-lead-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) create.mutate();
        }}
      >
        <Field label="Company">
          <input
            required
            autoComplete="organization"
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
          />
        </Field>
        <Field label="Contact name" optional>
          <input
            autoComplete="name"
            value={form.contact_name}
            onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
          />
        </Field>
        <Field label="Job title" optional>
          <input
            autoComplete="organization-title"
            value={form.job_title}
            onChange={(e) => setForm({ ...form, job_title: e.target.value })}
          />
        </Field>
        <Field label="Email" optional>
          <input
            type="email" autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Phone" optional>
          <input
            type="tel" autoComplete="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </Field>
        <Field label="City" optional>
          <input
            autoComplete="address-level2"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
        </Field>
        <Field label="Campaign" optional>
          <input
            autoComplete="off"
            value={form.campaign}
            onChange={(e) => setForm({ ...form, campaign: e.target.value })}
          />
        </Field>
        <div className="new-lead-pair">
          <div className="bw-group">
            <span className="bw-label">Came in via</span>
            <Select
              aria-label="Came in via"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value as Source })}
              mark={(value) => <ChannelIcon source={value} size={14} />}
              className="c-select-fill"
            >
              {SOURCES.map((source) => (
                <option key={source.value} value={source.value}>
                  {source.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="bw-group">
            <span className="bw-label">Stage</span>
            <Select
              aria-label="Stage"
              value={form.stage}
              onChange={(e) => setForm({ ...form, stage: e.target.value as Stage })}
              mark={(value) => <StageDot stage={value} />}
              className="c-select-fill"
            >
              {PIPELINE_STEPS.map((step) => (
                <option key={step} value={step}>
                  {STAGE_META[step].short}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </form>
    </SidePanel>
  );
}

const SLIDE = { type: "spring" as const, stiffness: 520, damping: 40, mass: 0.6 };

/** The stages as underline tabs: the line glides to the chosen one, each tab carries its count. */
function StageTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: string; label: string; count: number }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const still = useReducedMotion() ?? false;
  return (
    <div className="c-tabs c-tabs-ruled" role="tablist" aria-label="Stage">
      {tabs.map((tab, i) => {
        const on = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            className="c-tab"
            onClick={() => onChange(tab.value)}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              const next = (i + step + tabs.length) % tabs.length;
              onChange(tabs[next]!.value);
              e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
            }}
          >
            <span className="c-tab-label" data-text={tab.label}>
              {tab.label}
            </span>
            <span className="c-tab-count">{tab.count}</span>
            {on && <motion.span layoutId="stage-tab-line" className="c-tab-line" transition={still ? { duration: 0 } : SLIDE} />}
          </button>
        );
      })}
    </div>
  );
}
