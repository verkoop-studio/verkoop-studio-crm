import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../integrations/supabase/types";
import { matchedLeadCampaign } from "./inbound-campaign.ts";
import {
  callNow,
  DEFAULT_WEBSITE_CAMPAIGN,
  exactPattern,
  newWebsiteLead,
  saveNextStep,
  type WebsiteLead,
} from "./inbound-lead.ts";
import type { IntakeLog } from "./inbound-log.ts";

export type EnquiryInput = {
  companyId: string;
  lead: WebsiteLead & { notes?: string | undefined };
  /** The clock, as an ISO string. Tests set it; the intake uses the real one. */
  now?: () => string;
  /** Stores the visitor's GA4 identifiers for the lead. It must not throw. */
  recordAnalytics: (leadId: string) => Promise<void>;
  log: IntakeLog;
};

/** The HTTP answer of the intake: its status code and its JSON body. */
export type IntakeAnswer = { status: number; body: unknown };

/**
 * An ordinary website enquiry: a company with a contact, no booking.
 *
 * The lookups, the writes, their order and the answers are those of the
 * intake before it knew about next steps. Two things are added. Every
 * database error is logged. And a new lead gets its next step, "Bellen", in a
 * write of its own after everything else: when the database refuses it, the
 * refusal is logged and the answer is still `created`.
 */
export async function ingestEnquiry(
  admin: SupabaseClient<Database>,
  { companyId, lead, now = () => new Date().toISOString(), recordAnalytics, log }: EnquiryInput,
): Promise<IntakeAnswer> {
  const fail = (step: string, cause: unknown, error: string): IntakeAnswer => {
    log.failed(step, cause);
    return { status: 500, body: { error } };
  };
  const defaultCampaign = DEFAULT_WEBSITE_CAMPAIGN;

  // Match accounts only inside the company identified by this connection token.
  let existingId: string | null = null;
  if (lead.email) {
    const { data, error } = await admin
      .from("leads")
      .select("id")
      .eq("company_id", companyId)
      .ilike("email", exactPattern(lead.email))
      .limit(1);
    if (error) return fail("look up contact", error, "Could not look up the contact.");
    existingId = data?.[0]?.id ?? null;
  }
  if (!existingId) {
    const { data, error } = await admin
      .from("leads")
      .select("id")
      .eq("company_id", companyId)
      .ilike("company", exactPattern(lead.company))
      .limit(1);
    if (error) return fail("look up company", error, "Could not look up the company.");
    existingId = data?.[0]?.id ?? null;
  }

  const stamp = now();
  const noteLine = lead.notes ? `Aanvraag website (${stamp}): ${lead.notes}` : null;

  if (existingId) {
    const { data: current, error: currentError } = await admin
      .from("leads")
      .select("notes, campaign")
      .eq("id", existingId)
      .eq("company_id", companyId)
      .single();
    if (currentError) {
      return fail("load matched lead", currentError, "Could not load the matched lead.");
    }

    // A known contact can enter a running campaign. Re-tag the lead so
    // it turns up with the other entrants, and keep what it carried
    // before in the note.
    const campaign = matchedLeadCampaign(current?.campaign, lead.campaign ?? defaultCampaign);
    const noteLines = [
      current?.notes,
      noteLine,
      campaign.replaced
        ? `Campagne gewijzigd (${stamp}): ${campaign.replaced} → ${campaign.campaign}`
        : null,
    ].filter(Boolean);

    const { error } = await admin
      .from("leads")
      .update({
        last_touch_at: stamp,
        deleted_at: null,
        ...(noteLine || campaign.replaced ? { notes: noteLines.join("\n\n") } : {}),
        ...(campaign.campaign ? { campaign: campaign.campaign } : {}),
        ...(lead.contactName ? { contact_name: lead.contactName } : {}),
        ...(lead.phone ? { phone: lead.phone } : {}),
        ...(lead.email ? { email: lead.email } : {}),
      })
      .eq("id", existingId)
      .eq("company_id", companyId);
    if (error) return fail("update matched lead", error, error.message);

    const { error: activityError } = await admin.from("activities").insert({
      lead_id: existingId,
      company_id: companyId,
      channel: "note",
      direction: "inbound",
      body: lead.notes ?? `Nieuwe B2B-aanvraag via website.`,
    });
    if (activityError) return fail("add activity", activityError, activityError.message);

    await recordAnalytics(existingId);
    return { status: 200, body: { status: "matched", leadId: existingId } };
  }

  const { data: created, error } = await admin
    .from("leads")
    .insert(newWebsiteLead(lead, companyId, stamp, noteLine))
    .select("id")
    .single();
  if (error) return fail("insert lead", error, error.message);

  const { error: activityError } = await admin.from("activities").insert({
    lead_id: created.id,
    company_id: companyId,
    channel: "note",
    direction: "inbound",
    body: lead.notes ?? `Nieuwe B2B-aanvraag via website.`,
  });
  if (activityError) return fail("add activity", activityError, activityError.message);

  await recordAnalytics(created.id);

  // Last, and on its own: the lead is saved whatever happens here.
  await saveNextStep(admin, companyId, created.id, callNow(stamp), log);
  return { status: 201, body: { status: "created", leadId: created.id } };
}
