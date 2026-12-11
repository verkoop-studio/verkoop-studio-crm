import test from "node:test";
import assert from "node:assert/strict";
import {
  bookingChanges,
  bookingLine,
  bookingSchema,
  ingestBooking,
} from "../src/lib/inbound-booking.ts";
import { belgianDay, callNow, newWebsiteLead } from "../src/lib/inbound-lead.ts";

const COMPANY = "00000000-0000-4000-8000-000000000001";
const OTHER_COMPANY = "00000000-0000-4000-8000-000000000002";
const NOW = "2026-12-11T10:00:00.000Z";
const START = "2026-12-15T09:00:00.000Z";
const MOVED = "2026-12-16T13:30:00.000Z";
// `next_step_at` is a date column: these are the Belgian calendar days.
const TODAY = "2026-12-11";
const START_DAY = "2026-12-15";
const MOVED_DAY = "2026-12-16";
const HOST = { hostName: "Stef", hostEmail: "host@example.test" };

/**
 * An in-memory stand-in for the service-role client. It also plays the
 * database trigger `crm_private.queue_ga4_meeting`
 * (supabase/migrations/20261016072038_ga4_crm_meetings.sql): an UPDATE that
 * changes the stage to `meeting` queues `meeting_booked` for a lead with
 * stored GA4 identifiers, once per lead. An INSERT never fires it.
 */
function database(seed = {}, { fail } = {}) {
  const tables = { leads: [], profiles: [], user_roles: [], activities: [], ...seed };
  const attribution = new Set();
  const outbox = [];
  const writes = [];
  let serial = 0;
  const admin = {
    from: (table) => {
      const filters = [];
      let action = { type: "select" };
      let max = Infinity;
      const run = () => {
        if (fail?.table === table && fail.type === action.type) {
          return { data: null, error: { message: "offline" } };
        }
        if (action.type === "insert") {
          const row = { id: `${table}-${++serial}`, notes: null, owner_id: null, ...action.row };
          tables[table].push(row);
          writes.push({ table, type: "insert", row: action.row });
          return { data: [row], error: null };
        }
        const hit = tables[table].filter((row) => filters.every((filter) => filter(row)));
        if (action.type === "update") {
          for (const row of hit) {
            const toMeeting = action.patch.stage === "meeting" && row.stage !== "meeting";
            if (table === "leads" && toMeeting && attribution.has(row.id)) {
              if (!outbox.includes(row.id)) outbox.push(row.id);
            }
            Object.assign(row, action.patch);
          }
          writes.push({ table, type: "update", patch: action.patch });
          return { data: null, error: null };
        }
        return { data: hit.slice(0, max), error: null };
      };
      const query = {
        select: () => query,
        insert: (row) => ((action = { type: "insert", row }), query),
        update: (patch) => ((action = { type: "update", patch }), query),
        eq: (key, value) => (filters.push((row) => row[key] === value), query),
        ilike: (key, pattern) => {
          const exact = pattern.replace(/\\(.)/g, "$1").toLowerCase();
          filters.push((row) => String(row[key] ?? "").toLowerCase() === exact);
          return query;
        },
        limit: (count) => ((max = count), query),
        single: async () => {
          const { data, error } = run();
          return { data: data?.[0] ?? null, error };
        },
        then: (resolve, reject) => Promise.resolve().then(run).then(resolve, reject),
      };
      return query;
    },
  };
  return { admin, tables, outbox, writes, attribution };
}

const lead = (over = {}) => ({
  id: "lead-1",
  company_id: COMPANY,
  company: "Bakkerij Voorbeeld",
  email: "lead@example.test",
  stage: "new",
  notes: "Aanvraag website: eerste bericht",
  campaign: "Verkoop Studio website",
  next_step: "Bellen",
  next_step_at: "2026-12-10T08:00:00.000Z",
  owner_id: null,
  deleted_at: null,
  ...over,
});

const visitor = {
  company: "Voorbeeld Bezoeker",
  contactName: "Voorbeeld Bezoeker",
  email: "lead@example.test",
  phone: "+32400000000",
  campaign: "Verkoop Studio website",
};

/** Sends one booking, storing the GA4 identifiers the way the intake does. */
const send = (db, kind, { start = START, notes, input = visitor, booking = HOST } = {}) =>
  ingestBooking(db.admin, {
    companyId: COMPANY,
    lead: { ...input, ...(notes ? { notes } : {}) },
    booking: { kind, start, ...booking },
    stamp: NOW,
    beforeStageChange: async (leadId) => {
      db.attribution.add(leadId);
      db.writes.push({ table: "ga4_attribution", type: "insert", leadId });
    },
  });

test("a new website lead starts in new with the next step Bellen, due today", () => {
  const row = newWebsiteLead(visitor, COMPANY, NOW, "Aanvraag website: hallo");
  assert.equal(row.stage, "new");
  assert.equal(row.next_step, "Bellen");
  assert.equal(row.next_step_at, TODAY);
  assert.equal(row.source, "website");
  assert.equal(row.company_id, COMPANY);
  assert.equal(row.notes, "Aanvraag website: hallo");
  assert.deepEqual(callNow(NOW), { next_step: "Bellen", next_step_at: TODAY });
});

test("the booking field takes three kinds, a start time and a host", () => {
  for (const kind of ["booked", "moved", "cancelled"]) {
    assert.equal(bookingSchema.safeParse({ kind, start: START, hostName: "Stef" }).success, true);
  }
  assert.equal(
    bookingSchema.safeParse({ kind: "booked", start: "2026-12-15T10:00:00+01:00", ...HOST })
      .success,
    true,
  );
  for (const bad of [
    { kind: "rescheduled", start: START, hostName: "Stef" },
    { kind: "booked", start: "dinsdag 15 december om 10:00", hostName: "Stef" },
    { kind: "booked", start: "2026-12-15T10:00:00", hostName: "Stef" },
    { kind: "booked", start: START },
    { kind: "booked", start: START, hostName: "Stef", hostEmail: "not an address" },
  ]) {
    assert.equal(bookingSchema.safeParse(bad).success, false, JSON.stringify(bad));
  }
});

test("only a lead before the meeting stage is moved to meeting", () => {
  const booked = { kind: "booked", start: START, hostName: "Stef" };
  const call = { next_step: "Kennismaking met Stef om 10:00", next_step_at: START_DAY };
  for (const stage of ["new", "contacted", "engaged", "lost"]) {
    assert.deepEqual(bookingChanges(booked, stage, NOW), { stage: "meeting", ...call });
  }
  // No stage in the result: nothing writes it, so the trigger has nothing to see.
  for (const stage of ["meeting", "proposal", "won"]) {
    assert.deepEqual(bookingChanges(booked, stage, NOW), call);
  }
  const offset = { ...booked, start: "2026-12-15T10:00:00+01:00" };
  assert.equal(bookingChanges(offset, "new", NOW).next_step_at, START_DAY);
});

test("a cancelled call only reopens a lead that was in meeting", () => {
  const cancelled = { kind: "cancelled", start: START, hostName: "Stef" };
  const call = { next_step: "Bellen", next_step_at: TODAY };
  assert.deepEqual(bookingChanges(cancelled, "meeting", NOW), { stage: "new", ...call });
  for (const stage of ["new", "contacted", "engaged", "proposal"]) {
    assert.deepEqual(bookingChanges(cancelled, stage, NOW), call);
  }
  for (const stage of ["won", "lost"]) assert.deepEqual(bookingChanges(cancelled, stage, NOW), {});
});

test("a booked call moves the known lead to meeting and keeps the note line", async () => {
  const db = database({ leads: [lead()] });
  const line = "Gesprek geboekt: dinsdag 15 december om 10:00 met Stef\nFormulier: contact";
  const result = await send(db, "booked", { notes: line });

  assert.deepEqual(result, { ok: true, status: "matched", leadId: "lead-1", stage: "meeting" });
  const [stored] = db.tables.leads;
  assert.equal(stored.stage, "meeting");
  assert.equal(stored.next_step, "Kennismaking met Stef om 10:00");
  assert.equal(stored.next_step_at, START_DAY);
  assert.equal(stored.last_touch_at, NOW);
  assert.match(stored.notes, /^Aanvraag website: eerste bericht\n\nGesprek website \(/);
  assert.ok(stored.notes.endsWith(line));
  assert.equal(db.tables.leads.length, 1);
  assert.deepEqual(
    db.tables.activities.map(({ lead_id, company_id, channel, direction, body }) => ({
      lead_id,
      company_id,
      channel,
      direction,
      body,
    })),
    [{ lead_id: "lead-1", company_id: COMPANY, channel: "note", direction: "inbound", body: line }],
  );
  assert.deepEqual(db.outbox, ["lead-1"]);
});

test("the GA4 identifiers are stored before the stage changes", async () => {
  const db = database({ leads: [lead()] });
  await send(db, "booked");
  const order = db.writes.map((write) => `${write.table}:${write.type}`);
  assert.deepEqual(order, ["ga4_attribution:insert", "leads:update", "activities:insert"]);
});

test("a booking for an unknown address makes the lead, then moves it to meeting", async () => {
  const db = database();
  const result = await send(db, "booked");

  assert.equal(result.ok, true);
  assert.equal(result.status, "created");
  assert.equal(result.stage, "meeting");
  const [insert, , update] = db.writes;
  // Inserted in `new`: an insert into `meeting` would never queue the event.
  assert.equal(insert.type, "insert");
  assert.equal(insert.row.stage, "new");
  assert.equal(insert.row.source, "website");
  assert.equal(update.patch.stage, "meeting");
  const [stored] = db.tables.leads;
  assert.equal(stored.email, "lead@example.test");
  assert.equal(stored.stage, "meeting");
  assert.equal(stored.next_step_at, START_DAY);
  assert.match(stored.notes, /Gesprek geboekt: dinsdag 15 december om 10:00 met Stef$/);
  assert.deepEqual(db.outbox, [stored.id]);
});

test("a moved call changes the time and does not write the stage again", async () => {
  const db = database({ leads: [lead()] });
  await send(db, "booked");
  const before = db.writes.length;
  const result = await send(db, "moved", { start: MOVED });

  assert.deepEqual(result, { ok: true, status: "matched", leadId: "lead-1", stage: "meeting" });
  const [stored] = db.tables.leads;
  assert.equal(stored.stage, "meeting");
  assert.equal(stored.next_step, "Kennismaking met Stef om 14:30");
  assert.equal(stored.next_step_at, MOVED_DAY);
  const update = db.writes.slice(before).find((write) => write.type === "update");
  assert.equal("stage" in update.patch, false);
  assert.deepEqual(db.outbox, ["lead-1"]);
  assert.equal(db.tables.activities.length, 2);
  assert.match(stored.notes, /Gesprek verplaatst naar woensdag 16 december om 14:30 met Stef$/);
});

test("a cancelled call puts the lead back in new with Bellen due today", async () => {
  const db = database({ leads: [lead()] });
  await send(db, "booked");
  const result = await send(db, "cancelled");

  assert.deepEqual(result, { ok: true, status: "matched", leadId: "lead-1", stage: "new" });
  const [stored] = db.tables.leads;
  assert.equal(stored.stage, "new");
  assert.equal(stored.next_step, "Bellen");
  assert.equal(stored.next_step_at, TODAY);
  assert.match(stored.notes, /Gesprek geannuleerd \(was dinsdag 15 december om 10:00 met Stef\)$/);
  assert.deepEqual(db.outbox, ["lead-1"]);
});

test("the database sends meeting_booked once per lead, also after a new booking", async () => {
  const db = database({ leads: [lead()] });
  await send(db, "booked");
  await send(db, "moved", { start: MOVED });
  await send(db, "cancelled", { start: MOVED });
  await send(db, "booked");
  assert.equal(db.tables.leads[0].stage, "meeting");
  assert.deepEqual(db.outbox, ["lead-1"]);
});

test("a moved call that the CRM never saw booked still ends in meeting", async () => {
  const db = database({ leads: [lead({ stage: "contacted" })] });
  await send(db, "moved", { start: MOVED });
  assert.equal(db.tables.leads[0].stage, "meeting");
  assert.equal(db.tables.leads[0].next_step_at, MOVED_DAY);
  assert.deepEqual(db.outbox, ["lead-1"]);
});

test("a booking never pulls a lead back from proposal or won", async () => {
  for (const stage of ["proposal", "won"]) {
    const db = database({ leads: [lead({ stage })] });
    const result = await send(db, "booked");
    assert.equal(result.stage, stage);
    assert.equal(db.tables.leads[0].stage, stage);
    assert.equal(db.tables.leads[0].next_step_at, START_DAY);
    assert.deepEqual(db.outbox, []);
  }
});

test("the lead is matched on e-mail, without case, inside the token's company", async () => {
  const db = database({
    leads: [
      lead({ id: "other", company_id: OTHER_COMPANY }),
      // Same name as the visitor: a booking never matches on the company name.
      lead({ id: "namesake", company: "Voorbeeld Bezoeker", email: "someone@example.test" }),
      lead({ id: "mine", email: "Lead@Example.test" }),
    ],
  });
  const result = await send(db, "booked");
  assert.equal(result.leadId, "mine");
  const stage = Object.fromEntries(db.tables.leads.map((row) => [row.id, row.stage]));
  assert.deepEqual(stage, { other: "new", namesake: "new", mine: "meeting" });
});

test("the host owns the lead only when the host is a member of this company", async () => {
  const profiles = [
    { id: "user-host", email: "Host@example.test" },
    { id: "user-outsider", email: "outsider@example.test" },
  ];
  const user_roles = [
    { company_id: COMPANY, user_id: "user-host" },
    { company_id: OTHER_COMPANY, user_id: "user-outsider" },
  ];
  const member = database({ leads: [lead()], profiles, user_roles });
  await send(member, "booked");
  assert.equal(member.tables.leads[0].owner_id, "user-host");

  const outsider = database({ leads: [lead({ owner_id: "user-host" })], profiles, user_roles });
  await send(outsider, "booked", {
    booking: { hostName: "Iemand", hostEmail: "outsider@example.test" },
  });
  assert.equal(outsider.tables.leads[0].owner_id, "user-host");

  const unnamed = database({ leads: [lead()], profiles, user_roles });
  await send(unnamed, "booked", { booking: { hostName: "Stef" } });
  assert.equal(unnamed.tables.leads[0].owner_id, null);

  // A cancelled call leaves the owner where it was.
  await send(member, "cancelled", {
    booking: { hostName: "Iemand", hostEmail: "outsider@example.test" },
  });
  assert.equal(member.tables.leads[0].owner_id, "user-host");
});

test("a database failure is reported and leaves no half-written note", async () => {
  const lookup = database({ leads: [lead()] }, { fail: { table: "leads", type: "select" } });
  assert.deepEqual(await send(lookup, "booked"), {
    ok: false,
    error: "Could not look up the contact.",
  });
  assert.deepEqual(lookup.writes, []);

  const update = database({ leads: [lead()] }, { fail: { table: "leads", type: "update" } });
  assert.deepEqual(await send(update, "booked"), {
    ok: false,
    error: "Could not update the lead.",
  });
  assert.equal(update.tables.leads[0].stage, "new");
  assert.deepEqual(update.tables.activities, []);
});

test("the next step is filed under the Belgian day, also around midnight", () => {
  assert.equal(belgianDay("2026-12-14T23:30:00.000Z"), "2026-12-15");
  assert.equal(belgianDay("2026-07-01T21:59:00.000Z"), "2026-07-01");
  assert.equal(belgianDay("2026-07-01T22:00:00.000Z"), "2026-07-02");
  assert.match(belgianDay(NOW), /^\d{4}-\d{2}-\d{2}$/);
  const summer = { kind: "booked", start: "2026-07-01T07:00:00.000Z", hostName: "Stef" };
  assert.deepEqual(bookingChanges(summer, "meeting", NOW), {
    next_step: "Kennismaking met Stef om 09:00",
    next_step_at: "2026-07-01",
  });
});

test("the fallback note line is in Belgian time", () => {
  assert.equal(
    bookingLine({ kind: "booked", start: "2026-07-01T07:00:00.000Z", hostName: "Stef" }),
    "Gesprek geboekt: woensdag 1 juli om 09:00 met Stef",
  );
});
