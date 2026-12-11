import test from "node:test";
import assert from "node:assert/strict";
import { ingestEnquiry } from "../src/lib/inbound-enquiry.ts";
import { callNow, newWebsiteLead, saveNextStep } from "../src/lib/inbound-lead.ts";
import { bestEffort, databaseErrorReport, intakeLog } from "../src/lib/inbound-log.ts";
import { database, logbook, refuseNextStep } from "./intake-database.mjs";

const COMPANY = "00000000-0000-4000-8000-000000000001";
const NOW = "2026-12-11T10:00:00.000Z";
const TODAY = "2026-12-11";

const enquiry = {
  company: "Bakkerij Voorbeeld",
  contactName: "Voorbeeld Bezoeker",
  email: "lead@example.test",
  phone: "+32400000000",
  campaign: "Verkoop Studio website",
  notes: "Doel: meer klanten\nFormulier: contact",
  website: "https://bakkerij.example.test",
};

/** Sends one ordinary enquiry the way the route does. */
const send = (db, lead = enquiry) => {
  db.book ??= logbook();
  db.analytics ??= [];
  return ingestEnquiry(db.admin, {
    companyId: COMPANY,
    lead,
    now: () => NOW,
    recordAnalytics: async (leadId) => {
      db.analytics.push(leadId);
      db.writes.push({ table: "ga4_attribution", type: "insert", leadId });
    },
    log: db.book.log,
  });
};

const order = (db) => db.writes.map((write) => `${write.table}:${write.type}`);

test("the row of a new lead is the one the intake wrote before next steps", () => {
  const row = newWebsiteLead(
    { ...enquiry, jobTitle: "Zaakvoerder", city: "Gent", country: "België", linkedinUrl: "x" },
    COMPANY,
    NOW,
    "Aanvraag website: hallo",
  );
  // Byte for byte: the same columns, in the same order, with the same values.
  assert.equal(
    JSON.stringify(row),
    JSON.stringify({
      company: "Bakkerij Voorbeeld",
      company_id: COMPANY,
      source: "website",
      stage: "new",
      priority: 3,
      campaign: "Verkoop Studio website",
      last_touch_at: NOW,
      contact_name: "Voorbeeld Bezoeker",
      email: "lead@example.test",
      phone: "+32400000000",
      job_title: "Zaakvoerder",
      city: "Gent",
      country: "België",
      website: "https://bakkerij.example.test",
      linkedin_url: "x",
      notes: "Aanvraag website: hallo",
    }),
  );
  assert.equal("next_step" in row, false);
  assert.equal("next_step_at" in row, false);
  // Only the company is required; the campaign falls back as it always did.
  assert.equal(
    JSON.stringify(newWebsiteLead({ company: "Alleen Naam" }, COMPANY, NOW, null)),
    JSON.stringify({
      company: "Alleen Naam",
      company_id: COMPANY,
      source: "website",
      stage: "new",
      priority: 3,
      campaign: "Website inquiry",
      last_touch_at: NOW,
    }),
  );
  assert.deepEqual(callNow(NOW), { next_step: "Bellen", next_step_at: TODAY });
});

test("a new enquiry is created, and then gets the next step Bellen in its own write", async () => {
  const db = database();
  const answer = await send(db);

  const [stored] = db.tables.leads;
  assert.deepEqual(answer, { status: 201, body: { status: "created", leadId: stored.id } });
  assert.equal(stored.stage, "new");
  assert.equal(stored.next_step, "Bellen");
  assert.equal(stored.next_step_at, TODAY);
  assert.equal(stored.notes, `Aanvraag website (${NOW}): ${enquiry.notes}`);
  // The old writes in the old order, and only then the next step.
  assert.deepEqual(order(db), [
    "leads:insert",
    "activities:insert",
    "ga4_attribution:insert",
    "leads:update",
  ]);
  assert.deepEqual(db.writes[3].patch, { next_step: "Bellen", next_step_at: TODAY });
  assert.equal(db.tables.activities[0].body, enquiry.notes);
  assert.deepEqual(db.book.saved, ["next step"]);
  assert.deepEqual(db.book.failed, []);
});

test("a database that refuses the next step still answers created", async () => {
  const db = database({}, { refuse: refuseNextStep });
  const answer = await send(db);

  const [stored] = db.tables.leads;
  // Exactly the old answer: nothing in it says that the next step is missing.
  assert.deepEqual(answer, { status: 201, body: { status: "created", leadId: stored.id } });
  assert.equal(db.tables.leads.length, 1);
  assert.equal(stored.stage, "new");
  assert.equal(stored.email, "lead@example.test");
  assert.equal(db.tables.activities.length, 1);
  assert.deepEqual(db.analytics, [stored.id]);
  assert.equal("next_step" in stored, false);
  // One refused write, logged with the database's own words.
  assert.deepEqual(db.refused, [
    { table: "leads", type: "update", payload: { next_step: "Bellen", next_step_at: TODAY } },
  ]);
  assert.deepEqual(db.book.failed, [
    {
      step: "next step",
      error: {
        message: "Could not find the 'next_step' column of 'leads' in the schema cache",
        code: "PGRST204",
        details: null,
        hint: null,
      },
    },
  ]);
});

test("a known contact is matched as before, and no next step is written", async () => {
  const known = {
    id: "lead-1",
    company_id: COMPANY,
    company: "Bakkerij Voorbeeld",
    email: "Lead@Example.test",
    stage: "contacted",
    notes: "Eerder gesprek",
    campaign: "Gent outreach",
    deleted_at: "2026-11-01T00:00:00.000Z",
  };
  for (const options of [{}, { refuse: refuseNextStep }]) {
    const db = database({ leads: [{ ...known }] }, options);
    const answer = await send(db);

    assert.deepEqual(answer, { status: 200, body: { status: "matched", leadId: "lead-1" } });
    assert.deepEqual(order(db), ["leads:update", "activities:insert", "ga4_attribution:insert"]);
    assert.deepEqual(Object.keys(db.writes[0].patch), [
      "last_touch_at",
      "deleted_at",
      "notes",
      "contact_name",
      "phone",
      "email",
    ]);
    const [stored] = db.tables.leads;
    assert.equal(stored.stage, "contacted");
    assert.equal(stored.campaign, "Gent outreach");
    assert.equal(stored.deleted_at, null);
    assert.equal(stored.notes, `Eerder gesprek\n\nAanvraag website (${NOW}): ${enquiry.notes}`);
    assert.deepEqual(db.refused, []);
    assert.deepEqual(db.book.failed, []);
  }
});

test("a company without an address is matched on its name, as before", async () => {
  const db = database(
    { leads: [{ id: "lead-1", company_id: COMPANY, company: "bakkerij voorbeeld", notes: null }] },
    { refuse: refuseNextStep },
  );
  const answer = await send(db, { company: "Bakkerij Voorbeeld" });
  assert.deepEqual(answer, { status: 200, body: { status: "matched", leadId: "lead-1" } });
  assert.equal(db.tables.activities[0].body, "Nieuwe B2B-aanvraag via website.");
});

test("a next-step write that never answers does not hold the enquiry", async () => {
  const log = logbook();
  const never = {
    from: () => ({ update: () => ({ eq: () => ({ eq: () => new Promise(() => {}) }) }) }),
  };
  const started = Date.now();
  const saved = await bestEffort("next step", log.log, () => never.from().update().eq().eq(), 20);
  assert.equal(saved, false);
  assert.ok(Date.now() - started < 2000);
  assert.deepEqual(log.failed, [
    { step: "next step", error: { message: "No answer within 20 ms", code: "TIMEOUT" } },
  ]);

  // An exception from the client is a refusal like any other.
  const thrown = await bestEffort("next step", log.log, () => {
    throw new TypeError("fetch failed");
  });
  assert.equal(thrown, false);
  assert.equal(log.failed[1].error.message, "fetch failed");

  const db = database({ leads: [{ id: "lead-1", company_id: COMPANY }] });
  assert.equal(await saveNextStep(db.admin, COMPANY, "lead-1", callNow(NOW), log.log), true);
  assert.equal(db.tables.leads[0].next_step, "Bellen");
});

test("every failed database call of an enquiry is logged by its step", async () => {
  const cases = [
    [
      { fail: { table: "leads", type: "select" } },
      "look up contact",
      "Could not look up the contact.",
    ],
    [{ fail: { table: "leads", type: "insert" } }, "insert lead", "offline"],
    [{ fail: { table: "activities", type: "insert" } }, "add activity", "offline"],
  ];
  for (const [options, step, error] of cases) {
    const db = database({}, options);
    assert.deepEqual(await send(db), { status: 500, body: { error } });
    assert.deepEqual(
      db.book.failed.map((entry) => [entry.step, entry.error.message, entry.error.code]),
      [[step, "offline", "XX000"]],
    );
  }
  const matched = database(
    { leads: [{ id: "lead-1", company_id: COMPANY, email: "lead@example.test" }] },
    { fail: { table: "leads", type: "update" } },
  );
  assert.deepEqual(await send(matched), { status: 500, body: { error: "offline" } });
  assert.deepEqual(
    matched.book.failed.map((entry) => entry.step),
    ["update matched lead"],
  );
});

test("the log line carries the database's four fields and no lead data", () => {
  const secrets = [
    "tok_live_example_1234",
    "Bakkerij Voorbeeld",
    "lead@example.test",
    "+32400000000",
    "Doel: meer klanten",
  ];
  const report = databaseErrorReport(
    "insert lead",
    {
      message: 'new row for relation "leads" violates check constraint "leads_priority_check"',
      code: "23514",
      details:
        "Failing row contains (b1f0, Bakkerij Voorbeeld, lead@example.test, +32400000000, Doel: meer klanten).",
      hint: null,
      // Not one of the four fields: never copied.
      request: { headers: { "x-inbound-token": "tok_live_example_1234" } },
    },
    secrets,
  );
  assert.deepEqual(report, {
    step: "insert lead",
    message: 'new row for relation "leads" violates check constraint "leads_priority_check"',
    code: "23514",
    details: "Failing row contains ([hidden]).",
    hint: null,
  });

  const duplicate = databaseErrorReport(
    "insert lead",
    {
      message: 'duplicate key value violates unique constraint "leads_email_key"',
      code: "23505",
      details: "Key (email)=(someone.else@example.test) already exists.",
    },
    secrets,
  );
  assert.equal(duplicate.details, "Key (email)=([hidden]) already exists.");

  // A value that turns up anywhere else is taken out too, whatever its case.
  const echoed = databaseErrorReport(
    "update matched lead",
    {
      message: 'invalid input syntax for type date: "LEAD@example.test"',
      code: "22007",
      hint: "token tok_live_example_1234",
    },
    secrets,
  );
  assert.equal(echoed.message, 'invalid input syntax for type date: "[hidden]"');
  assert.equal(echoed.hint, "token [hidden]");

  // The message that names the missing column stays readable.
  const missing = databaseErrorReport(
    "next step",
    {
      message: "Could not find the 'next_step_at' column of 'leads' in the schema cache",
      code: "PGRST204",
    },
    secrets,
  );
  assert.equal(
    missing.message,
    "Could not find the 'next_step_at' column of 'leads' in the schema cache",
  );
  assert.deepEqual(databaseErrorReport("next step", new TypeError("fetch failed")), {
    step: "next step",
    message: "fetch failed",
    code: null,
    details: null,
    hint: null,
  });
  assert.equal(databaseErrorReport("x", "plain text").message, "plain text");
  assert.equal(databaseErrorReport("x", { message: "y".repeat(900) }).message.length, 301);
});

test("the server log gets one console.error line per failure and never throws", (t) => {
  const lines = [];
  t.mock.method(console, "error", (line) => lines.push(line));
  t.mock.method(console, "info", (line) => lines.push(line));
  const log = intakeLog(["lead@example.test"]);
  log.failed("insert lead", { message: "Key (email)=(lead@example.test) exists", code: "23505" });
  log.saved("next step");
  assert.deepEqual(lines, [
    '[inbound-lead] database error {"step":"insert lead","message":"Key (email)=([hidden]) exists","code":"23505","details":null,"hint":null}',
    "[inbound-lead] saved: next step",
  ]);

  const circular = {};
  circular.message = circular;
  assert.doesNotThrow(() => log.failed("insert lead", circular));
  t.mock.method(console, "error", () => {
    throw new Error("log is closed");
  });
  assert.doesNotThrow(() => log.failed("insert lead", { message: "x" }));
});
