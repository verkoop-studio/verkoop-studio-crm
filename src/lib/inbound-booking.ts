import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "../integrations/supabase/types";
import { matchedLeadCampaign } from "./inbound-campaign.ts";
import {
  belgianDay,
  belgianTime,
  callNow,
  DEFAULT_WEBSITE_CAMPAIGN,
  exactPattern,
  newWebsiteLead,
  type WebsiteLead,
} from "./inbound-lead.ts";

type Stage = Database["public"]["Enums"]["lead_stage"];
type LeadUpdate = Database["public"]["Tables"]["leads"]["Update"];

/**
 * A call the website's own calendar booked, moved or cancelled. It travels in
 * the `booking` field of the website intake, next to the lead's own fields.
 */
export const bookingSchema = z.object({
  kind: z.enum(["booked", "moved", "cancelled"]),
  /** When the call starts. For a cancelled call: when it would have started. */
  start: z.iso.datetime({ offset: true }),
  hostName: z.string().trim().min(1).max(120),
  /** Optional. A team member with this address becomes the lead's owner. */
  hostEmail: z.string().trim().email().max(200).optional(),
});
export type Booking = z.infer<typeof bookingSchema>;

export type BookingChanges = Pick<LeadUpdate, "stage" | "next_step" | "next_step_at">;

/** Stages a booked call lifts to `meeting`. A lost lead that books is open again. */
const BEFORE_MEETING: readonly Stage[] = ["new", "contacted", "engaged", "lost"];

/**
 * What a booking changes on a lead that is in `stage` now.
 *
 * `stage` is only in the result when it really changes. The GA4
 * `meeting_booked` event is queued by a database trigger on the change to
 * `meeting`, so a moved call, which leaves the stage alone, cannot queue it a
 * second time.
 *
 * A booked or moved call never pulls a lead back from `proposal` or `won`; it
 * only becomes that lead's next step. A cancelled call puts a lead in
 * `meeting` back in `new` with a call due today. A closed lead keeps its state.
 *
 * `next_step_at` is a date, so the time of the call goes in the text of the
 * next step.
 */
export function bookingChanges(booking: Booking, stage: Stage, stamp: string): BookingChanges {
  if (booking.kind === "cancelled") {
    if (stage === "meeting") return { stage: "new", ...callNow(stamp) };
    if (stage === "won" || stage === "lost") return {};
    return callNow(stamp);
  }
  return {
    ...(BEFORE_MEETING.includes(stage) ? { stage: "meeting" as const } : {}),
    next_step: `Kennismaking met ${booking.hostName} om ${belgianTime(booking.start)}`,
    next_step_at: belgianDay(booking.start),
  };
}

/**
 * The line for the lead's note when the website sends none. The website
 * writes its own line; this one is the fallback, in Belgian time.
 */
export function bookingLine(booking: Booking): string {
  const when = new Intl.DateTimeFormat("nl-BE", {
    timeZone: "Europe/Brussels",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(booking.start));
  if (booking.kind === "booked") return `Gesprek geboekt: ${when} met ${booking.hostName}`;
  if (booking.kind === "moved") return `Gesprek verplaatst naar ${when} met ${booking.hostName}`;
  return `Gesprek geannuleerd (was ${when} met ${booking.hostName})`;
}

/** The host as a member of this company, or null. Never a user of another company. */
async function hostMember(
  admin: SupabaseClient<Database>,
  companyId: string,
  hostEmail: string,
): Promise<string | null> {
  const profile = await admin
    .from("profiles")
    .select("id")
    .ilike("email", exactPattern(hostEmail))
    .limit(1);
  const userId = profile.data?.[0]?.id;
  if (profile.error || !userId) return null;
  const member = await admin
    .from("user_roles")
    .select("user_id")
    .eq("company_id", companyId)
    .eq("user_id", userId)
    .limit(1);
  return member.error || !member.data?.length ? null : userId;
}

export type BookingInput = {
  companyId: string;
  /** The lead as the website sent it. The e-mail address identifies the lead. */
  lead: WebsiteLead & { email: string; notes?: string | undefined };
  booking: Booking;
  /** The time of this request, as an ISO string. */
  stamp: string;
  /**
   * Runs once the lead exists and before its stage changes. The intake stores
   * the visitor's GA4 identifiers here: the trigger that queues
   * `meeting_booked` reads them at the moment the stage changes.
   */
  beforeStageChange?: (leadId: string) => Promise<void>;
};

export type BookingResult =
  | { ok: true; status: "created" | "matched"; leadId: string; stage: Stage }
  | { ok: false; error: string };

const CURRENT = "id, stage, notes, campaign";

/**
 * Applies a booked, moved or cancelled call to the lead with this e-mail
 * address, inside the company the connection token belongs to.
 *
 * A lead the CRM does not know yet is made first, in `new`, and moved to
 * `meeting` with a second write. That order is needed: the `meeting_booked`
 * trigger fires on an update of the stage, not on an insert.
 */
export async function ingestBooking(
  admin: SupabaseClient<Database>,
  { companyId, lead, booking, stamp, beforeStageChange }: BookingInput,
): Promise<BookingResult> {
  // The same lookup as an ordinary enquiry, so both find the same lead. A
  // booking is never matched on the company name: the website sends the
  // visitor's own name there.
  const found = await admin
    .from("leads")
    .select(CURRENT)
    .eq("company_id", companyId)
    .ilike("email", exactPattern(lead.email))
    .limit(1);
  if (found.error) return { ok: false, error: "Could not look up the contact." };

  let current = found.data?.[0] ?? null;
  const status = current ? "matched" : "created";
  if (!current) {
    const created = await admin
      .from("leads")
      .insert(newWebsiteLead(lead, companyId, stamp))
      .select(CURRENT)
      .single();
    if (created.error) return { ok: false, error: "Could not save the lead." };
    current = created.data;
  }

  await beforeStageChange?.(current.id);

  const changes = bookingChanges(booking, current.stage, stamp);
  const ownerId =
    booking.kind !== "cancelled" && booking.hostEmail
      ? await hostMember(admin, companyId, booking.hostEmail)
      : null;
  const text = lead.notes || bookingLine(booking);
  const campaign = matchedLeadCampaign(current.campaign, lead.campaign ?? DEFAULT_WEBSITE_CAMPAIGN);
  const notes = [
    current.notes,
    `Gesprek website (${stamp}): ${text}`,
    campaign.replaced
      ? `Campagne gewijzigd (${stamp}): ${campaign.replaced} → ${campaign.campaign}`
      : null,
  ].filter(Boolean);

  const updated = await admin
    .from("leads")
    .update({
      ...changes,
      last_touch_at: stamp,
      deleted_at: null,
      notes: notes.join("\n\n"),
      ...(ownerId ? { owner_id: ownerId } : {}),
      ...(campaign.campaign ? { campaign: campaign.campaign } : {}),
      ...(lead.contactName ? { contact_name: lead.contactName } : {}),
      ...(lead.phone ? { phone: lead.phone } : {}),
    })
    .eq("id", current.id)
    .eq("company_id", companyId);
  if (updated.error) return { ok: false, error: "Could not update the lead." };

  const activity = await admin.from("activities").insert({
    lead_id: current.id,
    company_id: companyId,
    channel: "note",
    direction: "inbound",
    body: text,
  });
  if (activity.error) return { ok: false, error: "Could not save the activity." };

  return { ok: true, status, leadId: current.id, stage: changes.stage ?? current.stage };
}
