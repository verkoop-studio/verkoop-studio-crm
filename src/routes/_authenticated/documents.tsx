import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { ChevronDown, ChevronSort, ChevronUp, Search, Upload } from "@/components/kit/icons";
import { Kpi as DashKpi, kpiCols } from "@/components/kit/ui";
import { format, startOfWeek, subWeeks } from "date-fns";
import { FilterPill, MenuItem, MenuLabel } from "@/components/kit/menu";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/components/rare/toast";
import { supabase } from "@/integrations/supabase/client";
import { usePipelineLeads } from "@/hooks/use-pipeline-leads";
import {
  documentSize,
  documentTitle,
  listLeadDocuments,
  listLeadsWithDocuments,
  openLeadDocument,
} from "@/lib/lead-documents";
import { STAGE_META, type Stage } from "@/lib/sales";
import { CompanyTile, Panel, Segmented, euro, lastTouch } from "@/components/sales-ui";

type SortKey = "company" | "latest" | "value";
const SORT_LABEL: Record<SortKey, string> = { company: "Company", latest: "Latest upload", value: "Deal value" };

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => ({ meta: [{ title: "Quotes and contracts | Sales" }] }),
  component: DocumentsPage,
});

type Kind = "all" | "quotes" | "contracts";

const GROUPS_SHOWN = 8;

/*
 * Quotes and contracts, grouped by company rather than listed flat.
 *
 * A document belongs to a lead, not to this page: it is uploaded on the lead
 * and appears here, so there is no second filing system to keep in step. Each
 * group therefore names its lead, its stage and its value, and links back.
 */
const SLIDE = { type: "spring" as const, stiffness: 520, damping: 40, mass: 0.6 };

function DocumentsPage() {
  const still = useReducedMotion() ?? false;
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const [sortBy, setSortBy] = useState<SortKey>("company");
  const [ascending, setAscending] = useState(true);
  const [showAll, setShowAll] = useState(false);

  const { data: leads = [] } = usePipelineLeads();
  const ids = leads.map((lead) => lead.id).sort();

  const { data: me } = useQuery({
    queryKey: ["profiles", "me"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("id", auth.user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const {
    data = [],
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["document-library", ids],
    queryFn: async () => {
      // Keep a few storage requests in flight at once, but still cover every lead.
      // Ask once which leads have a folder at all, then only read those.
      const withFiles = new Set(await listLeadsWithDocuments());
      const wanted = ids.filter((id) => withFiles.has(id));
      const results: { id: string; documents: Awaited<ReturnType<typeof listLeadDocuments>> }[] =
        [];
      let next = 0;
      await Promise.all(
        Array.from({ length: Math.min(4, wanted.length) }, async () => {
          while (next < wanted.length) {
            const id = wanted[next++];
            if (id) results.push({ id, documents: await listLeadDocuments(id) });
          }
        }),
      );
      return results;
    },
    /*
     * No polling here, deliberately.
     *
     * There is no single "list the documents" call: the bucket is read one
     * folder at a time, and listLeadDocuments asks for two per lead (quotes
     * and contracts). At 184 leads that is 368 storage requests, and on a
     * thirty-second timer it was 368 requests every thirty seconds for as
     * long as the tab stayed open — enough to keep the browser busy and make
     * everything else on the page feel sticky.
     *
     * Nothing here changes on its own. Uploading a file invalidates this key
     * from the lead sheet, which is the only way a document appears, so the
     * page is still correct the moment it matters.
     */
    staleTime: 5 * 60_000,
  });

  /*
   * Who filed it.
   *
   * The canvas writes each row as "Tanguy, 3 days ago, 412 kB", and the name
   * was coming out blank: storage's list() carries no `owner` on this version,
   * so there was nothing to look up and the row silently lost its first field.
   *
   * It is the signed-in user, always. `lead-documents` is readable only where
   * `owner_id = auth.uid()` (supabase/migrations/20260930160000_lead_documents
   * .sql), so every document this page can see is one you uploaded yourself.
   * That also means this page cannot show a colleague's paperwork the way the
   * canvas draws it; widening the policy is a decision about who may read whose
   * documents, and it belongs to whoever owns that call, not to this screen.
   */
  const uploader = () => me?.full_name?.split(" ")[0] ?? me?.email?.split("@")[0] ?? null;

  const term = query.trim().toLowerCase();
  const wanted = kind === "all" ? null : kind === "quotes" ? "quote" : "contract";

  const groups = data
    .map((group) => {
      const lead = leads.find((item) => item.id === group.id);
      return {
        id: group.id,
        company: lead?.company ?? "—",
        stage: lead?.stage ?? "new",
        value: lead?.value_estimate ?? null,
        documents: group.documents.filter(
          (document) =>
            (!wanted || document.category === wanted) &&
            (!term ||
              (lead?.company ?? "").toLowerCase().includes(term) ||
              documentTitle(document.name).toLowerCase().includes(term)),
        ),
      };
    })
    .filter((group) => group.documents.length > 0)
    .sort((a, b) => {
      const latest = (group: typeof a) => group.documents[0]?.created_at ?? "";
      const order =
        sortBy === "value"
          ? (a.value ?? -1) - (b.value ?? -1)
          : sortBy === "latest"
            ? latest(a).localeCompare(latest(b))
            : a.company.localeCompare(b.company, "en", { sensitivity: "base", numeric: true });
      return (ascending ? 1 : -1) * order || a.id.localeCompare(b.id);
    });

  const everything = data.flatMap((group) => group.documents);
  const quotes = everything.filter((document) => document.category === "quote").length;
  const contracts = everything.filter((document) => document.category === "contract").length;
  const withPaperwork = data.filter((group) => group.documents.length > 0).length;
  // Uploads per week over the last eight weeks, oldest first, for the tile sparklines.
  const thisWeek = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekStart = (i: number) => subWeeks(thisWeek, 7 - i);
  const weekly = (category: string) =>
    Array.from({ length: 8 }, (_, i) => {
      const from = weekStart(i).getTime();
      const to = from + 7 * 86_400_000;
      return everything.filter((d) => {
        const at = d.created_at ? Date.parse(d.created_at) : NaN;
        return d.category === category && at >= from && at < to;
      }).length;
    });
  const shownGroups = showAll ? groups : groups.slice(0, GROUPS_SHOWN);
  const restGroups = groups.length - shownGroups.length;
  const shownFiles = groups.reduce((sum, group) => sum + group.documents.length, 0);

  const open = async (path: string) => {
    const result = await openLeadDocument(path);
    if (!result.ok)
      toast.error(
        result.reason === "popup_blocked"
          ? "Allow pop-ups to open the document."
          : "Could not open document.",
      );
  };

  return (
    <div className="c-page-stack">
      <header className="c-page-head">
        <h1 className="c-page-title">Documents</h1>
        <Link to="/leads" className="c-button primary">
          <Upload size={15} aria-hidden="true" />
          Upload to a lead
        </Link>
      </header>

      <div className="c-tabs c-tabs-ruled" role="tablist" aria-label="Document type">
        {(
          [
            ["all", "All", everything.length],
            ["quotes", "Quotes", quotes],
            ["contracts", "Contracts", contracts],
          ] as const
        ).map(([key, label, count]) => (
          <button key={key} type="button" role="tab" aria-selected={kind === key} className="c-tab" onClick={() => setKind(key)}>
            <span className="c-tab-label" data-text={label}>
              {label}
            </span>
            <span className="c-tab-count">{count}</span>
            {kind === key && <motion.span layoutId="doc-tab-line" className="c-tab-line" transition={still ? { duration: 0 } : SLIDE} />}
          </button>
        ))}
      </div>

      <div className="c-toolbar">
        <label className="c-search">
          <Search size={15} aria-hidden="true" />
          <input
            id="doc-search"
            type="search"
            aria-label="Search company or document"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company or document"
          />
        </label>
        <FilterPill
          label="Sort by"
          icon={<ChevronSort size={14} aria-hidden="true" />}
          value={
            <>
              {SORT_LABEL[sortBy]}
              <span className="c-sort-dir" data-asc={ascending || undefined} aria-label={ascending ? "Ascending" : "Descending"}>
                <ChevronUp size={11} aria-hidden="true" />
                <ChevronDown size={11} aria-hidden="true" />
              </span>
            </>
          }
        >
          {(close) => (
            <>
              <MenuLabel>Sort by</MenuLabel>
              {(Object.keys(SORT_LABEL) as SortKey[]).map((key) => (
                <MenuItem
                  key={key}
                  selected={sortBy === key}
                  onSelect={() => {
                    setSortBy(key);
                    setAscending(key === "company");
                    close();
                  }}
                >
                  {SORT_LABEL[key]}
                </MenuItem>
              ))}
              <MenuLabel>Order</MenuLabel>
              <MenuItem selected={ascending} icon={<ChevronUp size={14} />} onSelect={() => (setAscending(true), close())}>
                Ascending
              </MenuItem>
              <MenuItem selected={!ascending} icon={<ChevronDown size={14} />} onSelect={() => (setAscending(false), close())}>
                Descending
              </MenuItem>
            </>
          )}
        </FilterPill>
      </div>

      {/* Counts */}
      <section className={kpiCols(3)}>
        <DashKpi
          label="Companies with paperwork"
          value={isPending || isError ? "—" : String(withPaperwork)}
          hint={`of ${leads.length} leads`}
          info="Leads with at least one quote or contract uploaded."
        />
        <DashKpi
          label="Quotes"
          tone="info"
          value={isPending || isError ? "—" : String(quotes)}
          hint="sent, across every stage"
          spark={weekly("quote")}
          sparkTip={(i) => `${weekly("quote")[i] ?? 0} in the week of ${format(weekStart(i), "d MMM")}`}
        />
        <DashKpi
          label="Contracts"
          tone="good"
          value={isPending || isError ? "—" : String(contracts)}
          hint={
            isPending || isError
              ? "signed and unsigned"
              : `on ${data.filter((g) => g.documents.some((d) => d.category === "contract")).length} companies`
          }
          spark={weekly("contract")}
          sparkTip={(i) => `${weekly("contract")[i] ?? 0} in the week of ${format(weekStart(i), "d MMM")}`}
        />
      </section>

      {/* The library */}
      <Panel className="flex flex-col">
        <span className="flex flex-wrap items-baseline gap-2.5 border-b border-hairline px-[18px] pb-3 pt-[15px]">
          <span className="text-[15px] font-semibold tracking-normal">Everything, by company</span>
          {/*
           * While the library is still being read this said "0 files across 0
           * companies", which is a statement, not a placeholder — and on a
           * slow connection it is a wrong one sitting next to a spinner.
           */}
          <span className="ml-auto text-[12px] text-caption vsp-nums">
            {isPending || isError
              ? "\u00a0"
              : kind === "all"
                ? `${everything.length} files across ${withPaperwork} companies`
                : `${shownFiles} shown, filtered to ${kind}`}
          </span>
        </span>

        {isPending && (
          <span role="status" aria-label="Loading documents" className="sk-cards">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="sk-company">
                <span className="sk sk-tile" style={{ animationDelay: `${i * 60}ms` }} />
                <span className="sk sk-line" style={{ width: `${140 + ((i * 53) % 90)}px`, animationDelay: `${i * 60}ms` }} />
              </span>
            ))}
          </span>
        )}
        {isError && (
          <span role="alert" className="px-[18px] py-8 text-[13px]">
            The document library could not be loaded in full.{" "}
            <button type="button" className="font-semibold text-link" onClick={() => refetch()}>
              Retry
            </button>
          </span>
        )}
        {/*
         * Three different empty libraries, and the way out of each. A
         * workspace with no leads cannot have paperwork at all, so sending
         * someone to "open a lead and upload its quote" would be a dead end.
         */}
        {!isPending && !isError && groups.length === 0 && (
          <span className="flex flex-wrap items-center gap-2 px-[18px] py-10 text-[13px] leading-[1.6] text-body-quiet">
            {leads.length === 0 ? (
              <>
                No leads in this workspace yet, so there is nothing to file against.{" "}
                <Link to="/import" className="font-semibold text-accent-ink underline">
                  Import a list
                </Link>
              </>
            ) : everything.length === 0 ? (
              "Your move: nothing is filed yet. Open a lead and upload its quote, and it appears here."
            ) : query.trim() ? (
              <>
                <span>{`Nothing matches ${query.trim()}.`}</span>
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="font-semibold text-accent-ink underline"
                >
                  Clear the search
                </button>
              </>
            ) : (
              <>
                <span>No {kind === "quotes" ? "quotes" : "contracts"} filed yet.</span>
                <button
                  type="button"
                  onClick={() => setKind("all")}
                  className="font-semibold text-accent-ink underline"
                >
                  Show everything
                </button>
              </>
            )}
          </span>
        )}

        {shownGroups.map((group) => {
          const quoteCount = group.documents.filter((d) => d.category === "quote").length;
          const contractCount = group.documents.length - quoteCount;
          const summary = [
            quoteCount ? `${quoteCount} ${quoteCount === 1 ? "quote" : "quotes"}` : null,
            contractCount
              ? `${contractCount} ${contractCount === 1 ? "contract" : "contracts"}`
              : null,
          ]
            .filter(Boolean)
            .join(" and ");
          const won = group.stage === "won";

          return (
            <div key={group.id} className="border-b border-hairline">
              <div className="flex items-center gap-[11px] px-[18px] pb-2.5 pt-3">
                <CompanyTile company={group.company} />
                <Link
                  to="/leads"
                  search={{ lead: group.id }}
                  translate="no"
                  className="text-[13px] font-semibold text-ink no-underline hover:underline"
                >
                  {group.company}
                </Link>
                <span
                  className="text-[11px]"
                  style={{ color: won ? "var(--vsp-good-ink)" : "var(--vsp-caption)" }}
                >
                  {STAGE_META[group.stage as Stage]?.short ?? group.stage}
                  {group.value != null ? ` · ${euro(group.value)}` : ""}
                </span>
                <span className="ml-auto text-[11px] text-caption">{summary}</span>
              </div>

              {group.documents.map((document) => {
                const skin =
                  document.category === "contract"
                    ? { bg: "var(--vsp-good-bg)", ink: "var(--vsp-good-ink)" }
                    : { bg: "var(--vsp-accent-tint)", ink: "var(--vsp-accent-ink)" };
                const by = uploader();
                return (
                  <button
                    key={document.id}
                    type="button"
                    onClick={() => void open(document.path)}
                    className="vsp-doc flex w-full items-center gap-3 py-2.5 pl-[18px] pr-[18px] text-left sm:pl-[57px]"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-7 shrink-0 items-center justify-center rounded-control"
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
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <path d="M14 2v6h6" />
                      </svg>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span translate="no" className="truncate text-[13px] text-ink">
                        {documentTitle(document.name)}
                      </span>
                      <span className="text-[11px] text-caption">
                        {[
                          by,
                          document.created_at
                            ? lastTouch(document.created_at).text.toLowerCase()
                            : null,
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
                    <span
                      aria-hidden="true"
                      className="vsp-open flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-accent-ink"
                    >
                      Open
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M14 4h6v6" />
                        <path d="M20 4 10 14" />
                        <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
                      </svg>
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })}

        <div className="flex flex-wrap items-center gap-3 bg-sunken px-[18px] py-3">
          {restGroups > 0 && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="rounded-[7px] border border-border bg-panel px-[13px] py-2 text-[12px] font-semibold text-ink"
            >
              {`Show the other ${restGroups} companies`}
            </button>
          )}
          <span className="min-w-0 flex-[1_1_280px] text-[11px] leading-[1.6] text-caption">
            A document belongs to a lead, not to this page. Upload it on the lead and it appears
            here; there is no second filing system to keep in step.
          </span>
        </div>
      </Panel>
    </div>
  );
}

