/** What the intake tells the server log about its database work. */
export type IntakeLog = {
  /** A database call that failed, by the name of its step. */
  failed: (step: string, error: unknown) => void;
  /** A write that may fail without failing the request, and that worked. */
  saved: (step: string) => void;
};

export type DatabaseErrorReport = {
  step: string;
  message: string | null;
  code: string | null;
  details: string | null;
  hint: string | null;
};

const LIMIT = 300;
const HIDDEN = "[hidden]";

const escaped = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Takes lead data out of a database message. PostgreSQL quotes the row in the
 * details of a failed constraint ("Failing row contains (…)", "Key
 * (email)=(…) already exists"), and an input error can repeat a value. Every
 * value in `secrets` is removed as well, wherever it turns up.
 */
function scrub(text: string, secrets: readonly string[]): string {
  let clean = text
    .replace(/Failing row contains \([\s\S]*\)/g, `Failing row contains (${HIDDEN})`)
    .replace(/=\([^)]*\)/g, `=(${HIDDEN})`);
  const values = [...new Set(secrets.map((secret) => secret.trim()))]
    .filter((secret) => secret.length >= 3)
    .sort((a, b) => b.length - a.length);
  for (const value of values) clean = clean.replace(new RegExp(escaped(value), "gi"), HIDDEN);
  return clean.length > LIMIT ? `${clean.slice(0, LIMIT)}…` : clean;
}

/**
 * The four fields of a database error that say what went wrong: `message`,
 * `code`, `details` and `hint`. Nothing else of the error is kept, and no
 * value from `secrets` (the lead's own fields, the intake token) is in it.
 */
export function databaseErrorReport(
  step: string,
  error: unknown,
  secrets: readonly string[] = [],
): DatabaseErrorReport {
  const source =
    error && typeof error === "object"
      ? (error as Record<string, unknown>)
      : { message: error == null ? null : String(error) };
  const field = (name: string) => {
    const value = source[name];
    if (value == null || value === "") return null;
    return scrub(typeof value === "string" ? value : String(value), secrets);
  };
  return {
    step,
    message: field("message"),
    code: field("code"),
    details: field("details"),
    hint: field("hint"),
  };
}

/**
 * The log of one intake request. It writes one line per failed database
 * call, as JSON, so the line can be searched for in the host's log. It never
 * throws: a log line may not be the reason a request fails.
 */
export function intakeLog(secrets: readonly string[] = []): IntakeLog {
  return {
    failed: (step, error) => {
      try {
        const report = databaseErrorReport(step, error, secrets);
        console.error(`[inbound-lead] database error ${JSON.stringify(report)}`);
      } catch {
        // Nothing to do: there is no second place to report to.
      }
    },
    saved: (step) => {
      try {
        console.info(`[inbound-lead] saved: ${step}`);
      } catch {
        // As above.
      }
    },
  };
}

type WriteResult = { error: unknown };

/**
 * Runs a write that may not fail the request. A refusal, an exception and no
 * answer within `timeoutMs` all end the same way: one log line and `false`.
 */
export async function bestEffort(
  step: string,
  log: IntakeLog,
  write: () => PromiseLike<WriteResult>,
  timeoutMs = 4000,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race<WriteResult>([
      Promise.resolve(write()),
      new Promise<WriteResult>((resolve) => {
        timer = setTimeout(
          () =>
            resolve({ error: { message: `No answer within ${timeoutMs} ms`, code: "TIMEOUT" } }),
          timeoutMs,
        );
      }),
    ]);
    if (result.error) {
      log.failed(step, result.error);
      return false;
    }
    log.saved(step);
    return true;
  } catch (error) {
    log.failed(step, error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
