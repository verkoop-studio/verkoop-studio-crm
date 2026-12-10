import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCompanyId } from "@/lib/company-context";
import type { Database } from "@/integrations/supabase/types";
export type Lead = Database["public"]["Tables"]["leads"]["Row"];
export const pipelineQueryKey = ["leads", "dashboard-pipeline"];

/*
 * The last list read in this tab, per company, so a reload draws the pages at
 * once and refreshes behind them. sessionStorage only: it survives a reload and
 * is gone when the tab closes, so the list never outlives the browsing session.
 */
const stashKey = () => `crm-leads:${getCompanyId() ?? ""}`;
function readStash(): { rows: Lead[]; at: number } | undefined {
  try {
    const raw = window.sessionStorage.getItem(stashKey());
    return raw ? (JSON.parse(raw) as { rows: Lead[]; at: number }) : undefined;
  } catch {
    return undefined;
  }
}
function writeStash(rows: Lead[]) {
  try {
    window.sessionStorage.setItem(stashKey(), JSON.stringify({ rows, at: Date.now() }));
  } catch {
    /* Over the storage quota: the next reload simply reads from the server. */
  }
}

/** Reads every lead in the workspace, 500 at a time. Shared by the hook and the route's early start. */
export async function fetchPipelineLeads(): Promise<Lead[]> {
  const rows: Lead[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) {
      writeStash(rows);
      return rows;
    }
  }
}

/**
 * Every lead in the workspace, read once and shared.
 *
 * This used to be two queries under two cache keys: one that asked the server
 * for the live leads, and one that asked for the live leads *and* the bin. Six
 * screens read the first, Leads reads the second, so moving between Leads and
 * anything else re-read all 184 rows from scratch every time, and the browser
 * held two copies of the same table that could disagree with each other.
 *
 * The bin is a handful of rows next to the pipeline, so there is nothing to be
 * saved by asking for it separately. One query fetches everything and the
 * filtering happens here, which means the dashboard, the flow, the library and
 * Settings all share a single cached read with Leads.
 */
export function usePipelineLeads(includeDeleted = false) {
  const query = useQuery({
    queryKey: pipelineQueryKey,
    queryFn: fetchPipelineLeads,
    // The tab's last list shows at once; being older than now, it is refetched on mount.
    initialData: () => readStash()?.rows,
    initialDataUpdatedAt: () => readStash()?.at,
    /*
     * Every screen in the product reads this one query, so it is the thing
     * most worth not re-fetching on sight. The dashboard's "Refreshed N min
     * ago" button is the deliberate way to pull again.
     */
    refetchInterval: 60_000,
    placeholderData: (previous) => previous,
  });

  const all = query.data;
  const data = useMemo(
    () => (includeDeleted ? all : all?.filter((lead) => !lead.deleted_at)),
    [all, includeDeleted],
  );

  return { ...query, data } as typeof query;
}
