import test from "node:test";
import assert from "node:assert/strict";
import {
  bookingChanges,
  bookingLine,
  bookingSchema,
  ingestBooking,
} from "../src/lib/inbound-booking.ts";
import { belgianDay } from "../src/lib/inbound-lead.ts";
import { database, logbook, refuseNextStep } from "./intake-database.mjs";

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

const lead = (over = {}) => ({
  id: "lead-1",
  company_id: COMPANY,
  company: "Bakkerij Voorbeeld",
  email: "lead@example.test",
  stage: "new",
  notes: "Aanvraag website: eerste bericht",
  campaign: "Verkoop Studio website",
  next_step: "Bellen",
  next_step_at: "2026-12-10",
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
    log: (db.book ??= logbook()).log,
  });

/** The writes of a database, as `table:type(columns)`. */
const shape = (db) =>
  db.writes.map((write) => {
    const columns = Object.keys(write.row ?? write.patch ?? {});
    return write.type === "update"
      ? `${write.table}:update(${columns.join(",")})`
      : `${write.table}:${write.type}`;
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

  assert.deepEqual(result, {
    ok: true,
    status: "matched",
    leadId: "lead-1",
    stage: "meeting",
    nextStepSaved: true,
  });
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
  assert.deepEqual(db.book.failed, []);
});

test("the stage, the next step and the owner are each a write of their own", async () => {
  const db = database({
    leads: [lead()],
    profiles: [{ id: "user-host", email: "host@example.test" }],
    user_roles: [{ company_id: COMPANY, user_id: "user-host" }],
  });
  await send(db, "booked");
  // The GA4 identifiers come first: the trigger reads them when the stage changes.
  assert.deepEqual(shape(db), [
    "ga4_attribution:insert",
    "leads:update(last_touch_at,deleted_at,notes,contact_name,phone)",
    "leads:update(stage)",
    "activities:insert",
    "leads:update(next_step,next_step_at)",
    "leads:update(owner_id)",
  ]);
  assert.deepEqual(db.book.saved, ["next step", "owner"]);
});

test("a database that refuses the next step still books, moves and cancels the call", async () => {
  const db = database({ leads: [lead()] }, { refuse: refuseNextStep });

  const booked = await send(db, "booked");
  assert.deepEqual(booked, {
    ok: true,
    status: "matched",
    leadId: "lead-1",
    stage: "meeting",
    nextStepSaved: false,
  });
  const [stored] = db.tables.leads;
  assert.equal(stored.stage, "meeting");
  assert.match(stored.notes, /Gesprek geboekt: dinsdag 15 december om 10:00 met Stef$/);
  assert.equal(db.tables.activities.length, 1);
  assert.deepEqual(db.outbox, ["lead-1"]);
  // The old next step is untouched, and the refusal is in the log.
  assert.equal(stored.next_step, "Bellen");
  assert.equal(stored.next_step_at, "2026-12-10");
  assert.deepEqual(
    db.book.failed.map(({ step, error }) => [step, error.code]),
    [["next step", "PGRST204"]],
  );

  const moved = await send(db, "moved", { start: MOVED });
  assert.equal(moved.ok, true);
  assert.equal(moved.stage, "meeting");
  assert.equal(moved.nextStepSaved, false);
  assert.match(stored.notes, /Gesprek verplaatst naar woensdag 16 december om 14:30 met Stef$/);

  const cancelled = await send(db, "cancelled", { start: MOVED });
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.stage, "new");
  assert.equal(stored.stage, "new");
  assert.equal(db.tables.activities.length, 3);
  assert.equal(db.refused.length, 3);
  assert.ok(db.writes.every((write) => !("next_step" in (write.row ?? write.patch ?? {}))));
});

test("a refused next step does not stop a booking from making the lead", async () => {
  const db = database({}, { refuse: refuseNextStep });
  const result = await send(db, "booked");
  assert.equal(result.ok, true);
  assert.equal(result.status, "created");
  assert.equal(result.stage, "meeting");
  assert.equal(result.nextStepSaved, false);
  assert.equal(db.tables.leads.length, 1);
  assert.equal(db.tables.leads[0].stage, "meeting");
  assert.deepEqual(db.outbox, [db.tables.leads[0].id]);
});

test("a refused or silent owner write does not fail the booking", async () => {
  const seed = () => ({
    leads: [lead()],
    profiles: [{ id: "user-host", email: "host@example.test" }],
    user_roles: [{ company_id: COMPANY, user_id: "user-host" }],
  });
  const refuseOwner = (table, type, payload) =>
    payload && "owner_id" in payload
      ? { message: "Lead owner must belong to this company", code: "P0001" }
      : null;
  const refused = database(seed(), { refuse: refuseOwner });
  const result = await send(refused, "booked");
  assert.equal(result.ok, true);
  assert.equal(result.nextStepSaved, true);
  assert.equal(refused.tables.leads[0].owner_id, null);
  assert.deepEqual(
    refused.book.failed.map(({ step }) => step),
    ["owner"],
  );

  // The lookup of the host fails: the call is booked, the owner is left alone.
  const offline = database(seed(), { fail: { table: "profiles", type: "select" } });
  assert.equal((await send(offline, "booked")).ok, true);
  assert.equal(offline.tables.leads[0].stage, "meeting");
  assert.deepEqual(
    offline.book.failed.map(({ step }) => step),
    ["look up host"],
  );
});

test("a booking for an unknown address makes the lead, then moves it to meeting", async () => {
  const db = database();
  const result = await send(db, "booked");

  assert.equal(result.ok, true);
  assert.equal(result.status, "created");
  assert.equal(result.stage, "meeting");
  const [insert] = db.writes;
  // Inserted in `new`: an insert into `meeting` would never queue the event.
  assert.equal(insert.type, "insert");
  assert.equal(insert.row.stage, "new");
  assert.equal(insert.row.source, "website");
  // The row of an ordinary enquiry: no next step in the insert.
  assert.equal("next_step" in insert.row, false);
  assert.equal("next_step_at" in insert.row, false);
  assert.deepEqual(shape(db).slice(1, 4), [
    "ga4_attribution:insert",
    "leads:update(last_touch_at,deleted_at,notes,contact_name,phone)",
    "leads:update(stage)",
  ]);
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

  assert.deepEqual(result, {
    ok: true,
    status: "matched",
    leadId: "lead-1",
    stage: "meeting",
    nextStepSaved: true,
  });
  const [stored] = db.tables.leads;
  assert.equal(stored.stage, "meeting");
  assert.equal(stored.next_step, "Kennismaking met Stef om 14:30");
  assert.equal(stored.next_step_at, MOVED_DAY);
  const updates = db.writes.slice(before).filter((write) => write.type === "update");
  assert.equal(updates.length, 2);
  assert.ok(updates.every((update) => !("stage" in update.patch)));
  assert.deepEqual(db.outbox, ["lead-1"]);
  assert.equal(db.tables.activities.length, 2);
  assert.match(stored.notes, /Gesprek verplaatst naar woensdag 16 december om 14:30 met Stef$/);
});

test("a cancelled call puts the lead back in new with Bellen due today", async () => {
  const db = database({ leads: [lead()] });
  await send(db, "booked");
  const result = await send(db, "cancelled");

  assert.deepEqual(result, {
    ok: true,
    status: "matched",
    leadId: "lead-1",
    stage: "new",
    nextStepSaved: true,
  });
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

  assert.deepEqual(
    lookup.book.failed.map(({ step, error }) => [step, error.message]),
    [["booking: look up contact", "offline"]],
  );

  const update = database({ leads: [lead()] }, { fail: { table: "leads", type: "update" } });
  assert.deepEqual(await send(update, "booked"), {
    ok: false,
    error: "Could not update the lead.",
  });
  assert.equal(update.tables.leads[0].stage, "new");
  assert.deepEqual(update.tables.activities, []);

  // The stage is a write of its own, and it is one that fails the request.
  const refuseStage = (table, type, payload) =>
    payload && "stage" in payload && type === "update"
      ? { message: "Authenticated lead update required", code: "P0001" }
      : null;
  const stage = database({ leads: [lead()] }, { refuse: refuseStage });
  assert.deepEqual(await send(stage, "booked"), {
    ok: false,
    error: "Could not change the stage.",
  });
  assert.equal(stage.tables.leads[0].stage, "new");
  assert.match(stage.tables.leads[0].notes, /Gesprek geboekt/);
  assert.deepEqual(
    stage.book.failed.map(({ step }) => step),
    ["booking: change stage"],
  );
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
