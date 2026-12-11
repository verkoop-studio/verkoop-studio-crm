import type { Database } from "../integrations/supabase/types";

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

/** The next step "call this lead", due today. */
export const callNow = (stamp: string) => ({
  next_step: CALL_STEP,
  next_step_at: belgianDay(stamp),
});

/**
 * The row for a lead the website sends for the first time. It starts in `new`
 * with a call that is due today, so it is on top of the list of who to contact.
 * A lead without a next step and a date is one nobody is asked to follow up.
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
    ...callNow(stamp),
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
