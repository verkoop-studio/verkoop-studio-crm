import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../integrations/supabase/types";
import { bestEffort, type IntakeLog } from "./inbound-log.ts";

type LeadInsert = Database["public"]["Tables"]["leads"]["Insert"];

/** What the website intake reads from an enquiry to make a lead. */
export type WebsiteLead = {
  company: string;
  contactName?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  jobTitle?: string | undefined;
  city?: string | undefined;
  country?: string | undefined;
  website?: string | undefined;
  linkedinUrl?: string | undefined;
  campaign?: string | undefined;
};

/** Escapes the wildcards of an `ilike`, so it compares the whole value without case. */
export const exactPattern = (value: string) => value.replace(/[\\%_]/g, "\\$&");

/** Campaign for a website lead that names none. */
export const DEFAULT_WEBSITE_CAMPAIGN = "Website inquiry";

/** The first thing to do with a lead that asked to be contacted. */
export const CALL_STEP = "Bellen";

const BRUSSELS = "Europe/Brussels";
const dayParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: BRUSSELS,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * The calendar day of a moment, in Belgium, as `YYYY-MM-DD`. `next_step_at`
 * is a `date` column: it holds a day, not a time. The day is worked out here,
 * so a moment just after midnight in Belgium is not filed under the day before.
 */
export function belgianDay(instant: string): string {
  const parts = Object.fromEntries(
    dayParts.formatToParts(new Date(instant)).map((part) => [part.type, part.value]),
  );
  return `${parts["year"]}-${parts["month"]}-${parts["day"]}`;
}

/** The time of a moment on the clock in Belgium, as `HH:MM`. */
export const belgianTime = (instant: string) =>
  new Intl.DateTimeFormat("nl-BE", {
    timeZone: BRUSSELS,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(instant));

export type NextStep = { next_step: string; next_step_at: string };

/** The next step "call this lead", due today. */
export const callNow = (stamp: string): NextStep => ({
  next_step: CALL_STEP,
  next_step_at: belgianDay(stamp),
});

/**
 * The row for a lead the website sends for the first time. These are the
 * columns the intake has always written, in the same order, and nothing else.
 * The next step is not in it: `saveNextStep` writes it afterwards, so that a
 * database that refuses the next step cannot refuse the lead.
 */
export function newWebsiteLead(
  lead: WebsiteLead,
  companyId: string,
  stamp: string,
  notes?: string | null,
): LeadInsert {
  return {
    company: lead.company,
    company_id: companyId,
    source: "website",
    stage: "new",
    priority: 3,
    campaign: lead.campaign ?? DEFAULT_WEBSITE_CAMPAIGN,
    last_touch_at: stamp,
    ...(lead.contactName ? { contact_name: lead.contactName } : {}),
    ...(lead.email ? { email: lead.email } : {}),
    ...(lead.phone ? { phone: lead.phone } : {}),
    ...(lead.jobTitle ? { job_title: lead.jobTitle } : {}),
    ...(lead.city ? { city: lead.city } : {}),
    ...(lead.country ? { country: lead.country } : {}),
    ...(lead.website ? { website: lead.website } : {}),
    ...(lead.linkedinUrl ? { linkedin_url: lead.linkedinUrl } : {}),
    ...(notes ? { notes } : {}),
  };
}

/**
 * Writes the next step of a lead, as a write of its own. It never fails the
 * request: a refusal is logged and the answer is `false`.
 */
export function saveNextStep(
  admin: SupabaseClient<Database>,
  companyId: string,
  leadId: string,
  step: NextStep,
  log: IntakeLog,
): Promise<boolean> {
  return bestEffort("next step", log, () =>
    admin
      .from("leads")
      .update({ next_step: step.next_step, next_step_at: step.next_step_at })
      .eq("id", leadId)
      .eq("company_id", companyId),
  );
}
