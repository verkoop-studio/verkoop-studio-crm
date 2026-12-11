// Shared by the website intake tests. Not a test file itself.

/** What PostgREST answers when a write names a column the table does not have. */
export const unknownColumn = (column) => ({
  message: `Could not find the '${column}' column of 'leads' in the schema cache`,
  code: "PGRST204",
  details: null,
  hint: null,
});

/**
 * A database that refuses every write that carries a next step, whatever
 * else is in it. This is the production failure of 2026-12-11: the insert of
 * a new lead was refused once it also carried `next_step` and `next_step_at`.
 */
export const refuseNextStep = (table, type, payload) => {
  for (const column of ["next_step", "next_step_at"]) {
    if (payload && column in payload) return unknownColumn(column);
  }
  return null;
};

/** Collects what the intake logs, in place of the server log. */
export function logbook() {
  const failed = [];
  const saved = [];
  return {
    failed,
    saved,
    log: {
      failed: (step, error) => failed.push({ step, error }),
      saved: (step) => saved.push(step),
    },
  };
}

/**
 * An in-memory stand-in for the service-role client.
 *
 * It plays the database trigger `crm_private.queue_ga4_meeting`
 * (supabase/migrations/20261016072038_ga4_crm_meetings.sql): an UPDATE that
 * changes the stage to `meeting` queues `meeting_booked` for a lead with
 * stored GA4 identifiers, once per lead. An INSERT never fires it.
 *
 * `fail` breaks one kind of call on one table. `refuse` is asked before every
 * write and returns an error to refuse it. `hang` never answers one kind of
 * call on one table.
 */
export function database(seed = {}, { fail, refuse, hang } = {}) {
  const tables = { leads: [], profiles: [], user_roles: [], activities: [], ...seed };
  const attribution = new Set();
  const outbox = [];
  const writes = [];
  const refused = [];
  let serial = 0;
  const admin = {
    from: (table) => {
      const filters = [];
      let action = { type: "select" };
      let max = Infinity;
      const run = () => {
        if (fail?.table === table && fail.type === action.type) {
          return { data: null, error: { message: "offline", code: "XX000" } };
        }
        const payload = action.row ?? action.patch;
        const refusal = action.type === "select" ? null : refuse?.(table, action.type, payload);
        if (refusal) {
          refused.push({ table, type: action.type, payload });
          return { data: null, error: refusal };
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
      const answer = () =>
        hang?.table === table && hang.type === action.type
          ? new Promise(() => {})
          : Promise.resolve().then(run);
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
          const { data, error } = await answer();
          if (error) return { data: null, error };
          return data?.[0]
            ? { data: data[0], error: null }
            : { data: null, error: { message: "No rows", code: "PGRST116" } };
        },
        then: (resolve, reject) => answer().then(resolve, reject),
      };
      return query;
    },
  };
  return { admin, tables, outbox, writes, refused, attribution };
}
