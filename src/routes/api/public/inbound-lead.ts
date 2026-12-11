import { ga4Context } from "@/lib/ga4-intake";
import { bookingSchema, ingestBooking } from "@/lib/inbound-booking";
import { resolveInboundCompany } from "@/lib/inbound-company";
import { ingestEnquiry } from "@/lib/inbound-enquiry";
import { intakeLog } from "@/lib/inbound-log";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-inbound-token, authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const payloadSchema = z.object({
  ga4: z.unknown().optional(),
  company: z.string().trim().min(1).max(200),
  contactName: z.string().trim().max(200).optional(),
  email: z.string().trim().email().max(200).optional(),
  phone: z.string().trim().max(60).optional(),
  jobTitle: z.string().trim().max(150).optional(),
  city: z.string().trim().max(120).optional(),
  country: z.string().trim().max(120).optional(),
  website: z.string().trim().max(300).optional(),
  linkedinUrl: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(4000).optional(),
  campaign: z.string().trim().max(200).optional(),
  contactType: z.literal("person").optional(),
  submissionId: z.string().uuid().optional(),
  // A call the website's own calendar booked, moved or cancelled for this lead.
  booking: bookingSchema.optional(),
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export const Route = createFileRoute("/api/public/inbound-lead")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),
      POST: async ({ request }) => {
        if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
          return json({ error: "Website lead intake is not configured yet." }, 503);
        }
        const token =
          request.headers.get("x-inbound-token") ??
          request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
          "";
        if (!token) return json({ error: "Invalid token" }, 401);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        let companyId: string | null;
        try {
          companyId = await resolveInboundCompany(
            supabaseAdmin,
            token,
            process.env["INBOUND_LEAD_TOKEN"],
          );
        } catch (error) {
          intakeLog([token]).failed("load connection settings", error);
          return json({ error: "Could not load website connection settings." }, 503);
        }
        if (!companyId) return json({ error: "Invalid token" }, 401);

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return json({ error: "Body must be JSON" }, 400);
        }

        const parsed = payloadSchema.safeParse(raw);
        if (!parsed.success) {
          return json({ error: "Invalid payload", details: parsed.error.flatten() }, 400);
        }
        const { ga4, booking, ...lead } = parsed.data;
        // The log names the step and the database's own error. The lead's
        // fields and the token are taken out of anything it writes.
        const log = intakeLog([
          token,
          ...Object.values(lead).filter((value) => typeof value === "string"),
        ]);
        const analytics = ga4Context(ga4);
        const recordAnalytics = async (leadId: string) => {
          if (!analytics) return;
          try {
            const { error } = await supabaseAdmin.rpc("record_ga4_attribution", {
              _company: companyId,
              _lead: leadId,
              _client: analytics.clientId,
              ...(analytics.sessionId ? { _session: analytics.sessionId } : {}),
            });
            if (error) {
              console.error("[ga4] Could not store website attribution");
              log.failed("store analytics", error);
            }
          } catch (error) {
            console.error("[ga4] Attribution storage unavailable");
            log.failed("store analytics", error);
          }
        };

        if (booking) {
          const email = lead.email;
          if (!email) return json({ error: "A booking requires the lead's email." }, 400);
          const result = await ingestBooking(supabaseAdmin, {
            companyId,
            lead: { ...lead, email },
            booking,
            stamp: new Date().toISOString(),
            // Before the stage changes: the meeting_booked trigger reads it then.
            beforeStageChange: recordAnalytics,
            log,
          });
          if (!result.ok) return json({ error: result.error }, 500);
          return json(
            {
              status: result.status,
              leadId: result.leadId,
              booking: booking.kind,
              stage: result.stage,
              nextStepSaved: result.nextStepSaved,
            },
            result.status === "created" ? 201 : 200,
          );
        }

        if (lead.contactType === "person") {
          if (!lead.submissionId || (!lead.email && !lead.phone)) {
            return json(
              { error: "Personal leads require a submissionId and email or phone." },
              400,
            );
          }
          const { data, error } = await supabaseAdmin.rpc("ingest_website_contact", {
            _company: companyId,
            _submission_id: lead.submissionId,
            _payload: lead,
          });
          if (error) {
            log.failed("ingest website contact", error);
            return json(
              { error: "Could not save the website contact. Retry this submission." },
              503,
            );
          }
          return json(data);
        }

        const answer = await ingestEnquiry(supabaseAdmin, {
          companyId,
          lead,
          recordAnalytics,
          log,
        });
        return json(answer.body, answer.status);
      },
    },
  },
});
