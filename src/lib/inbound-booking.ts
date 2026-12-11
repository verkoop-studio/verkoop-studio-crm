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
  saveNextStep,
  type WebsiteLead,
} from "./inbound-lead.ts";
import { bestEffort, type IntakeLog } from "./inbound-log.ts";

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
  log: IntakeLog,
): Promise<string | null> {
  const profile = await admin
    .from("profiles")
    .select("id")
    .ilike("email", exactPattern(hostEmail))
    .limit(1);
  if (profile.error) log.failed("look up host", profile.error);
  const userId = profile.data?.[0]?.id;
  if (profile.error || !userId) return null;
  const member = await admin
    .from("user_roles")
    .select("user_id")
    .eq("company_id", companyId)
    .eq("user_id", userId)
    .limit(1);
  if (member.error) log.failed("look up host membership", member.error);
  return member.error || !member.data?.length ? null : userId;
}

/**
 * Makes the host the owner of the lead, as a write of its own. Neither the
 * lookup nor the write can fail the request.
 */
async function saveOwner(
  admin: SupabaseClient<Database>,
  companyId: string,
  leadId: string,
  hostEmail: string,
  log: IntakeLog,
): Promise<boolean> {
  let ownerId: string | null = null;
  try {
    ownerId = await hostMember(admin, companyId, hostEmail, log);
  } catch (error) {
    log.failed("look up host", error);
  }
  if (!ownerId) return false;
  const owner = ownerId;
  return bestEffort("owner", log, () =>
    admin.from("leads").update({ owner_id: owner }).eq("id", leadId).eq("company_id", companyId),
  );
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
  log: IntakeLog;
};

export type BookingResult =
  | {
      ok: true;
      status: "created" | "matched";
      leadId: string;
      stage: Stage;
      /** Whether the next step was written. `null`: this booking does not change it. */
      nextStepSaved: boolean | null;
    }
  | { ok: false; error: string };

const CURRENT = "id, stage, notes, campaign";

/**
 * Applies a booked, moved or cancelled call to the lead with this e-mail
 * address, inside the company the connection token belongs to.
 *
 * The writes are apart, in this order:
 *
 * 1. the lead itself, when the CRM does not know the address (the same row
 *    as an ordinary enquiry);
 * 2. the note, with the columns the intake has always written on a known lead;
 * 3. the stage, only when it changes;
 * 4. the activity;
 * 5. the next step;
 * 6. the owner.
 *
 * The lookup and writes 1 to 4 can fail the request. The next step and the
 * owner cannot: a refusal is logged and the request still succeeds. So a
 * database that will not take a next step still moves the lead to `meeting`.
 *
 * A lead the CRM does not know yet is made in `new` and then moved to
 * `meeting`. That order is needed: the `meeting_booked` trigger fires on an
 * update of the stage, not on an insert.
 */
export async function ingestBooking(
  admin: SupabaseClient<Database>,
  { companyId, lead, booking, stamp, beforeStageChange, log }: BookingInput,
): Promise<BookingResult> {
  const fail = (step: string, cause: unknown, error: string): BookingResult => {
    log.failed(step, cause);
    return { ok: false, error };
  };

  // The same lookup as an ordinary enquiry, so both find the same lead. A
  // booking is never matched on the company name: the website sends the
  // visitor's own name there.
  const found = await admin
    .from("leads")
    .select(CURRENT)
    .eq("company_id", companyId)
    .ilike("email", exactPattern(lead.email))
    .limit(1);
  if (found.error)
    return fail("booking: look up contact", found.error, "Could not look up the contact.");

  let current = found.data?.[0] ?? null;
  const status = current ? "matched" : "created";
  if (!current) {
    const created = await admin
      .from("leads")
      .insert(newWebsiteLead(lead, companyId, stamp))
      .select(CURRENT)
      .single();
    if (created.error)
      return fail("booking: insert lead", created.error, "Could not save the lead.");
    current = created.data;
  }
  const leadId = current.id;

  try {
    await beforeStageChange?.(leadId);
  } catch (error) {
    log.failed("booking: store analytics", error);
  }

  const { stage, next_step, next_step_at } = bookingChanges(booking, current.stage, stamp);
  const text = lead.notes || bookingLine(booking);
  const campaign = matchedLeadCampaign(current.campaign, lead.campaign ?? DEFAULT_WEBSITE_CAMPAIGN);
  const notes = [
    current.notes,
    `Gesprek website (${stamp}): ${text}`,
    campaign.replaced
      ? `Campagne gewijzigd (${stamp}): ${campaign.replaced} → ${campaign.campaign}`
      : null,
  ].filter(Boolean);

  const noted = await admin
    .from("leads")
    .update({
      last_touch_at: stamp,
      deleted_at: null,
      notes: notes.join("\n\n"),
      ...(campaign.campaign ? { campaign: campaign.campaign } : {}),
      ...(lead.contactName ? { contact_name: lead.contactName } : {}),
      ...(lead.phone ? { phone: lead.phone } : {}),
    })
    .eq("id", leadId)
    .eq("company_id", companyId);
  if (noted.error) return fail("booking: update note", noted.error, "Could not update the lead.");

  if (stage) {
    const staged = await admin
      .from("leads")
      .update({ stage })
      .eq("id", leadId)
      .eq("company_id", companyId);
    if (staged.error)
      return fail("booking: change stage", staged.error, "Could not change the stage.");
  }

  const activity = await admin.from("activities").insert({
    lead_id: leadId,
    company_id: companyId,
    channel: "note",
    direction: "inbound",
    body: text,
  });
  if (activity.error)
    return fail("booking: add activity", activity.error, "Could not save the activity.");

  const nextStepSaved =
    next_step && next_step_at
      ? await saveNextStep(admin, companyId, leadId, { next_step, next_step_at }, log)
      : null;
  if (booking.kind !== "cancelled" && booking.hostEmail) {
    await saveOwner(admin, companyId, leadId, booking.hostEmail, log);
  }

  return { ok: true, status, leadId, stage: stage ?? current.stage, nextStepSaved };
}
