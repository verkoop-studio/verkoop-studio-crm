import test from "node:test";
import assert from "node:assert/strict";
import {
  STUDIO_ACCOUNTS_MAX_COMPANIES,
  buildStudioAccounts,
  handleStudioAccountsRequest,
  loadStudioAccounts,
  studioAccountsMethodNotAllowed,
  studioAccountsMonths,
} from "../src/lib/studio-accounts.ts";

const token = "a".repeat(64);
const now = new Date("2026-12-11T09:00:00.000Z");
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

// PostgREST stand-in: rows per table, the filters this endpoint uses, exact
// counts, and the 1,000-row page limit a real project applies.
function fakeDb(tables, { failOn = null } = {}) {
  const queries = [];
  return {
    queries,
    from(table) {
      const query = {
        table,
        columns: null,
        head: false,
        filters: [],
        orders: [],
        range: null,
        limit: null,
      };
      queries.push(query);
      const filter = (test) => (query.filters.push(test), builder);
      const builder = {
        select: (columns, options = {}) => (
          (query.columns = columns),
          (query.head = Boolean(options.head)),
          builder
        ),
        eq: (column, value) => filter((row) => row[column] === value),
        is: (column, value) => filter((row) => (row[column] ?? null) === value),
        gt: (column, value) => filter((row) => row[column] > value),
        gte: (column, value) => filter((row) => row[column] >= value),
        order: (column, options) => (query.orders.push([column, options]), builder),
        range: (from, to) => ((query.range = [from, to]), builder),
        limit: (count) => ((query.limit = count), builder),
        then: (resolve, reject) => {
          if (failOn === table)
            return Promise.resolve({
              data: null,
              count: null,
              error: new Error(`${table} is down`),
            }).then(resolve, reject);
          let rows = (tables[table] ?? []).filter((row) =>
            query.filters.every((test) => test(row)),
          );
          const count = rows.length;
          for (const [column, options] of [...query.orders].reverse()) {
            rows = [...rows].sort(
              (a, b) =>
                (a[column] < b[column] ? -1 : a[column] > b[column] ? 1 : 0) *
                (options?.ascending === false ? -1 : 1),
            );
          }
          if (query.range) rows = rows.slice(query.range[0], query.range[1] + 1);
          if (query.limit !== null) rows = rows.slice(0, query.limit);
          rows = rows.slice(0, 1000);
          return Promise.resolve(
            query.head
              ? { data: null, count, error: null }
              : { data: rows, count: null, error: null },
          ).then(resolve, reject);
        },
      };
      return builder;
    },
  };
}

const studio = uuid(1);
const fresh = uuid(2);
const empty = uuid(3);
const tables = {
  profiles: [
    {
      id: uuid(11),
      created_at: "2025-06-01T10:00:00+00:00",
      email: "old@example.test",
      full_name: "Old Person",
    },
    {
      id: uuid(12),
      created_at: "2026-11-30T23:30:00+00:00",
      email: "nov@example.test",
      full_name: "Nov Person",
    },
    {
      id: uuid(13),
      created_at: "2026-12-01T00:10:00+00:00",
      email: "dec@example.test",
      full_name: "Dec Person",
    },
    {
      id: uuid(14),
      created_at: "2026-12-10T12:00:00+00:00",
      email: "dec2@example.test",
      full_name: "Dec Two",
    },
  ],
  companies: [
    {
      id: studio,
      name: "Verkoop Studio",
      created_by: null,
      created_at: "2026-10-11T09:47:05+00:00",
    },
    {
      id: fresh,
      name: "Fresh Company",
      created_by: uuid(13),
      created_at: "2026-12-02T08:00:00+00:00",
    },
    { id: empty, name: "", created_by: uuid(14), created_at: "2026-12-10T12:05:00+00:00" },
  ],
  user_roles: [
    { id: uuid(21), company_id: studio, user_id: uuid(11) },
    { id: uuid(22), company_id: studio, user_id: uuid(12) },
    { id: uuid(23), company_id: fresh, user_id: uuid(13) },
    { id: uuid(24), company_id: fresh, user_id: uuid(11) },
    { id: uuid(25), company_id: empty, user_id: uuid(14) },
  ],
  leads: [
    ...Array.from({ length: 501 }, (_, i) => ({
      id: uuid(1000 + i),
      company_id: studio,
      deleted_at: null,
      created_at: new Date(Date.UTC(2026, 9, 12) + i * 3_600_000).toISOString(),
      email: `lead${i}@example.test`,
    })),
    {
      id: uuid(3000),
      company_id: studio,
      deleted_at: "2026-11-01T00:00:00+00:00",
      created_at: "2026-12-11T08:00:00.000Z",
    },
    { id: uuid(3001), company_id: fresh, deleted_at: null, created_at: "2026-12-03T10:00:00.000Z" },
    { id: uuid(3002), company_id: fresh, deleted_at: null, created_at: "2026-12-05T10:00:00.000Z" },
  ],
  company_invitations: [
    { id: uuid(31), accepted_at: null, revoked_at: null, expires_at: "2026-12-15T00:00:00.000Z" },
    { id: uuid(32), accepted_at: null, revoked_at: null, expires_at: "2026-12-01T00:00:00.000Z" }, // expired
    {
      id: uuid(33),
      accepted_at: "2026-12-02T00:00:00.000Z",
      revoked_at: null,
      expires_at: "2026-12-15T00:00:00.000Z",
    },
    {
      id: uuid(34),
      accepted_at: null,
      revoked_at: "2026-12-02T00:00:00.000Z",
      expires_at: "2026-12-15T00:00:00.000Z",
    },
  ],
  account_requests: [
    { id: uuid(41), status: "pending" },
    { id: uuid(42), status: "approved" },
    { id: uuid(43), status: "declined" },
  ],
};

const request = (headers = {}, method = "GET") =>
  new Request("https://crm.example.test/api/integrations/studio/accounts", { method, headers });
const deps = (db, overrides = {}) => ({
  token,
  configured: true,
  admin: async () => db,
  now: () => now,
  ...overrides,
});

test("months run oldest first up to the current month, across a year boundary", () => {
  assert.deepEqual(studioAccountsMonths(new Date("2027-02-03T00:00:00Z"), 4), [
    "2026-11",
    "2026-12",
    "2027-01",
    "2027-02",
  ]);
  assert.equal(studioAccountsMonths(now).length, 12);
  assert.equal(studioAccountsMonths(now)[0], "2026-01");
  // The 31st never skips a month.
  assert.deepEqual(studioAccountsMonths(new Date("2026-03-31T23:00:00Z"), 3), [
    "2026-01",
    "2026-02",
    "2026-03",
  ]);
});

test("the figures count what is in the database, and nothing about a person leaves", async () => {
  const db = fakeDb(tables);
  const body = await loadStudioAccounts(db, now);
  assert.deepEqual(body.totals, {
    accounts: 4,
    companies: 3,
    members: 5,
    leads: 503, // the deleted lead is not counted
    pendingInvitations: 1, // not the expired, accepted or revoked ones
    pendingRequests: 1,
  });
  assert.equal(body.schemaVersion, 1);
  assert.equal(body.complete, true);
  assert.equal(body.generatedAt, now.toISOString());
  // Newest first; an empty name is replaced, never sent as an empty string.
  assert.deepEqual(
    body.companies.map((c) => [c.name, c.members, c.leads, c.tier, c.lastLeadAt]),
    [
      ["(no name)", 1, 0, "Free", null],
      ["Fresh Company", 2, 2, "Free", "2026-12-05T10:00:00.000Z"],
      [
        "Verkoop Studio",
        2,
        501,
        "Growing",
        new Date(Date.UTC(2026, 9, 12) + 500 * 3_600_000).toISOString(),
      ],
    ],
  );
  assert.equal(body.companies[1].createdAt, "2026-12-02T08:00:00.000Z");
  // Per month, in UTC; the account from 2025 is outside the twelve months.
  assert.deepEqual(body.created.accounts.slice(-2), [
    { month: "2026-11", count: 1 },
    { month: "2026-12", count: 2 },
  ]);
  assert.equal(
    body.created.accounts.reduce((sum, m) => sum + m.count, 0),
    3,
  );
  assert.deepEqual(body.created.companies.slice(-3), [
    { month: "2026-10", count: 1 },
    { month: "2026-11", count: 0 },
    { month: "2026-12", count: 2 },
  ]);
  const sent = JSON.stringify(body);
  assert.doesNotMatch(sent, /@example\.test|Person|Dec Two|created_by|user_id/);
  // Read only, and never a lead's contents: only ids and dates are selected from leads and profiles.
  for (const query of db.queries) {
    if (query.table === "leads")
      assert.ok(["id", "created_at"].includes(query.columns), query.columns);
    if (query.table === "profiles")
      assert.ok(["id", "created_at"].includes(query.columns), query.columns);
  }
});

test("lists longer than one page are read to the end", async () => {
  const many = Array.from({ length: 2300 }, (_, i) => ({
    id: uuid(50_000 + i),
    company_id: i % 2 ? studio : fresh,
    user_id: uuid(i),
  }));
  const body = await loadStudioAccounts(fakeDb({ ...tables, user_roles: many }), now);
  assert.equal(body.totals.members, 2300);
  assert.equal(body.companies.find((c) => c.id === studio).members, 1150);
});

test("more companies than the list carries: the newest are listed, the totals count all", () => {
  const companies = Array.from({ length: STUDIO_ACCOUNTS_MAX_COMPANIES + 5 }, (_, i) => ({
    id: uuid(i + 1),
    name: `Company ${i + 1}`,
    created_at: new Date(Date.UTC(2026, 0, 1) + i * 86_400_000).toISOString(),
  }));
  const body = buildStudioAccounts(
    {
      accounts: 0,
      accountDates: [],
      companies,
      memberships: [],
      leads: 0,
      pendingInvitations: 0,
      pendingRequests: 0,
      figures: new Map(),
    },
    now,
  );
  assert.equal(body.complete, false);
  assert.equal(body.totals.companies, STUDIO_ACCOUNTS_MAX_COMPANIES + 5);
  assert.equal(body.companies.length, STUDIO_ACCOUNTS_MAX_COMPANIES);
  assert.equal(body.companies[0].name, `Company ${STUDIO_ACCOUNTS_MAX_COMPANIES + 5}`);
  assert.equal(body.companies.at(-1).name, "Company 6");
});

test("only the configured token gets in, in either letter case", async () => {
  const db = fakeDb(tables);
  let response = await handleStudioAccountsRequest(
    request({ Authorization: `Bearer ${token}` }),
    deps(db),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await response.json()).totals.companies, 3);
  response = await handleStudioAccountsRequest(
    request({ Authorization: `Bearer ${token.toUpperCase()}` }),
    deps(db),
  );
  assert.equal(response.status, 200);

  for (const headers of [
    {},
    { Authorization: "Bearer " + "b".repeat(64) },
    { Authorization: "Bearer short" },
    { Authorization: token },
    { Authorization: `Basic ${token}` },
    { Cookie: `token=${token}` },
  ]) {
    const before = db.queries.length;
    response = await handleStudioAccountsRequest(request(headers), deps(db));
    assert.equal(response.status, 401, JSON.stringify(headers));
    assert.equal(response.headers.get("www-authenticate"), "Bearer");
    assert.deepEqual(await response.json(), { error: "Invalid token" });
    assert.equal(db.queries.length, before, "the database was read without a valid token");
  }
});

test("without a proper token on the server the endpoint is off, whatever is sent", async () => {
  const db = fakeDb(tables);
  for (const configuredToken of [undefined, "", "short", "g".repeat(64), token + "0"]) {
    for (const sent of [token, configuredToken ?? "", ""]) {
      const response = await handleStudioAccountsRequest(
        request(sent ? { Authorization: `Bearer ${sent}` } : {}),
        deps(db, { token: configuredToken }),
      );
      assert.equal(response.status, 503);
    }
  }
  const response = await handleStudioAccountsRequest(
    request({ Authorization: `Bearer ${token}` }),
    deps(db, { configured: false }),
  );
  assert.equal(response.status, 503);
  assert.equal(db.queries.length, 0);
});

test("a database failure is a 503 that says nothing about the cause", async () => {
  for (const table of [
    "profiles",
    "companies",
    "user_roles",
    "leads",
    "company_invitations",
    "account_requests",
  ]) {
    const response = await handleStudioAccountsRequest(
      request({ Authorization: `Bearer ${token}` }),
      deps(fakeDb(tables, { failOn: table })),
    );
    assert.equal(response.status, 503, table);
    assert.deepEqual(await response.json(), { error: "Could not load the accounts." });
  }
  const response = await handleStudioAccountsRequest(
    request({ Authorization: `Bearer ${token}` }),
    deps(null, {
      admin: async () => {
        throw new Error("no client");
      },
    }),
  );
  assert.equal(response.status, 503);
});

test("other methods get a JSON 405", async () => {
  const response = studioAccountsMethodNotAllowed();
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET, HEAD");
});
