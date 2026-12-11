import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../integrations/supabase/types";
import { tierFor } from "./billing.ts";
import { currentExportBearerToken } from "./current-export.ts";

// How many accounts the Sales CRM has, for Verkoop Studio's own admin page.
//
// That page lives in Verkoop Studio Performance (/admin there) and asks this
// endpoint server to server. The contract is fixed on both sides: keep field
// names, limits and status codes stable, and raise schemaVersion to change it.
//
// It is the one place that reads across every company, so it is deliberately
// narrow. It sends counts, month totals, and per company its name, creation
// date, member count, lead count and tier. Nothing about a person leaves: no
// email, no name, no lead. Widening it is a decision about personal data, not
// a tidy-up.
//
// Access is one secret, STUDIO_ACCOUNTS_TOKEN, held by this server and by
// Performance (there: CRM_STUDIO_TOKEN). It belongs to no company and is not
// stored in the database, so no company administrator can read or mint it.

export const STUDIO_ACCOUNTS_PATH = "/api/integrations/studio/accounts";
/** Companies listed one by one, newest first. The totals always count all of them. */
export const STUDIO_ACCOUNTS_MAX_COMPANIES = 200;
export const STUDIO_ACCOUNTS_MONTHS = 12;
const TOKEN_PATTERN = /^[0-9a-f]{64}$/i;
/** PostgREST answers at most this many rows at once, so longer lists are read in pages. */
const PAGE = 1000;
const MAX_PAGES = 50;
/** Per-company lead counts run this many at a time. */
const CONCURRENCY = 8;

type Admin = SupabaseClient<Database>;
type MonthCount = { month: string; count: number };

export type StudioAccountsCompany = {
  id: string;
  name: string;
  createdAt: string;
  members: number;
  leads: number;
  /** The pricing tier its lead count puts it on (src/lib/billing.ts). */
  tier: string;
  lastLeadAt: string | null;
};

export type StudioAccounts = {
  schemaVersion: 1;
  /** False when there are more companies than the list carries. */
  complete: boolean;
  generatedAt: string;
  totals: {
    /** People with a login. */
    accounts: number;
    companies: number;
    /** Memberships: a person in two companies counts twice. */
    members: number;
    /** Leads that are not deleted, across all companies. */
    leads: number;
    pendingInvitations: number;
    pendingRequests: number;
  };
  created: { accounts: MonthCount[]; companies: MonthCount[] };
  companies: StudioAccountsCompany[];
};

/** "2026-12" for a date, in UTC. */
const monthOf = (date: Date) => date.toISOString().slice(0, 7);

/** The last n months up to and including this one, oldest first. */
export function studioAccountsMonths(now: Date, n = STUDIO_ACCOUNTS_MONTHS) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  return Array.from({ length: n }, (_, i) =>
    monthOf(new Date(Date.UTC(year, month - n + 1 + i, 1))),
  );
}

function perMonth(dates: readonly string[], months: readonly string[]): MonthCount[] {
  const counts = new Map(months.map((month) => [month, 0]));
  for (const date of dates) {
    const month = date.slice(0, 7);
    if (counts.has(month)) counts.set(month, counts.get(month)! + 1);
  }
  return months.map((month) => ({ month, count: counts.get(month)! }));
}

type CompanyRow = { id: string; name: string; created_at: string };
type CompanyFigures = { leads: number; lastLeadAt: string | null };

/** Shapes the rows into the contract. Pure, so the arithmetic is testable without a database. */
export function buildStudioAccounts(
  input: {
    accounts: number;
    accountDates: readonly string[];
    companies: readonly CompanyRow[];
    /** One entry per membership: the company it belongs to. */
    memberships: readonly string[];
    leads: number;
    pendingInvitations: number;
    pendingRequests: number;
    /** Lead figures for the companies that are listed. */
    figures: ReadonlyMap<string, CompanyFigures>;
  },
  now: Date = new Date(),
): StudioAccounts {
  const months = studioAccountsMonths(now);
  const members = new Map<string, number>();
  for (const company of input.memberships) members.set(company, (members.get(company) ?? 0) + 1);
  const newest = [...input.companies].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || a.id.localeCompare(b.id),
  );
  const listed = newest.slice(0, STUDIO_ACCOUNTS_MAX_COMPANIES);
  return {
    schemaVersion: 1,
    complete: listed.length === newest.length,
    generatedAt: now.toISOString(),
    totals: {
      accounts: input.accounts,
      companies: input.companies.length,
      members: input.memberships.length,
      leads: input.leads,
      pendingInvitations: input.pendingInvitations,
      pendingRequests: input.pendingRequests,
    },
    created: {
      accounts: perMonth(input.accountDates, months),
      companies: perMonth(
        input.companies.map((company) => new Date(company.created_at).toISOString()),
        months,
      ),
    },
    companies: listed.map((company) => {
      const figures = input.figures.get(company.id) ?? { leads: 0, lastLeadAt: null };
      return {
        id: company.id,
        name: Array.from(company.name).slice(0, 200).join("") || "(no name)",
        createdAt: new Date(company.created_at).toISOString(),
        members: members.get(company.id) ?? 0,
        leads: figures.leads,
        tier: tierFor(figures.leads).name,
        lastLeadAt: figures.lastLeadAt ? new Date(figures.lastLeadAt).toISOString() : null,
      };
    }),
  };
}

/** Every row of a query, read in pages. The query must have a stable order. */
async function allRows<Row>(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: unknown }>,
) {
  const rows: Row[] = [];
  for (let index = 0; index < MAX_PAGES; index++) {
    const { data, error } = await page(index * PAGE, index * PAGE + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) return rows;
  }
  throw new Error("Too many rows for the accounts endpoint.");
}

async function exact(query: PromiseLike<{ count: number | null; error: unknown }>) {
  const { count, error } = await query;
  if (error || typeof count !== "number") throw error ?? new Error("No count returned.");
  return count;
}

/** Reads the figures with the service role. Read only: every statement is a select. */
export async function loadStudioAccounts(admin: Admin, now: Date = new Date()) {
  const months = studioAccountsMonths(now);
  const since = `${months[0]}-01T00:00:00.000Z`;
  const head = { count: "exact", head: true } as const;
  const [
    accounts,
    leads,
    pendingInvitations,
    pendingRequests,
    accountDates,
    companies,
    memberships,
  ] = await Promise.all([
    exact(admin.from("profiles").select("id", head)),
    exact(admin.from("leads").select("id", head).is("deleted_at", null)),
    exact(
      admin
        .from("company_invitations")
        .select("id", head)
        .is("accepted_at", null)
        .is("revoked_at", null)
        .gt("expires_at", now.toISOString()),
    ),
    exact(admin.from("account_requests").select("id", head).eq("status", "pending")),
    allRows((from, to) =>
      admin
        .from("profiles")
        .select("created_at")
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    allRows((from, to) =>
      admin
        .from("companies")
        .select("id, name, created_at")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    allRows((from, to) =>
      admin
        .from("user_roles")
        .select("company_id")
        .order("id", { ascending: true })
        .range(from, to),
    ),
  ]);

  // Lead figures only for the companies that are listed, a few at a time.
  const listed = [...companies]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || a.id.localeCompare(b.id))
    .slice(0, STUDIO_ACCOUNTS_MAX_COMPANIES);
  const figures = new Map<string, CompanyFigures>();
  for (let index = 0; index < listed.length; index += CONCURRENCY) {
    await Promise.all(
      listed.slice(index, index + CONCURRENCY).map(async (company) => {
        const [count, last] = await Promise.all([
          exact(
            admin
              .from("leads")
              .select("id", head)
              .eq("company_id", company.id)
              .is("deleted_at", null),
          ),
          admin
            .from("leads")
            .select("created_at")
            .eq("company_id", company.id)
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .limit(1),
        ]);
        if (last.error) throw last.error;
        figures.set(company.id, { leads: count, lastLeadAt: last.data?.[0]?.created_at ?? null });
      }),
    );
  }

  return buildStudioAccounts(
    {
      accounts,
      accountDates: accountDates.map((row) => new Date(row.created_at).toISOString()),
      companies,
      memberships: memberships.map((row) => row.company_id),
      leads,
      pendingInvitations,
      pendingRequests,
      figures,
    },
    now,
  );
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Compares digests, so the time it takes says nothing about the token itself. */
async function sameToken(given: string, expected: string) {
  return (await sha256(given.toLowerCase())) === (await sha256(expected.toLowerCase()));
}

export const studioAccountsMethodNotAllowed = () =>
  json({ error: "Method not allowed" }, 405, { Allow: "GET, HEAD" });

export type StudioAccountsDependencies = {
  /** STUDIO_ACCOUNTS_TOKEN as configured; anything but 64 hex characters turns the endpoint off. */
  token: string | undefined;
  configured: boolean;
  admin: () => Promise<Admin>;
  now?: () => Date;
};

export async function handleStudioAccountsRequest(
  request: Request,
  { token, configured, admin, now = () => new Date() }: StudioAccountsDependencies,
) {
  const expected = (token ?? "").trim();
  if (!configured || !TOKEN_PATTERN.test(expected)) {
    return json({ error: "The accounts endpoint is not configured yet." }, 503);
  }
  const given = currentExportBearerToken(request.headers.get("authorization"));
  if (!given || !(await sameToken(given, expected))) {
    return json({ error: "Invalid token" }, 401, { "WWW-Authenticate": "Bearer" });
  }
  try {
    return json(await loadStudioAccounts(await admin(), now()));
  } catch {
    // The cause stays on the server: an error message may name a table or a row.
    return json({ error: "Could not load the accounts." }, 503);
  }
}
