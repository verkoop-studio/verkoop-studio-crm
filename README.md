# Sales CRM

Independent React / TanStack Start application with Supabase authentication and PostgreSQL.

Run `npm install`, configure `.env` from `.env.example`, then run `npm run dev`.
Build with `npm run build`; start the resulting server with `node .output/server/index.mjs` and the server environment variables configured.

The production CRM is deployed at https://crm.verkoop.studio and uses its configured Supabase project. Preserve the populated production database; bootstrap scripts below are for a new empty installation only.

For a new project, apply every file in `supabase/migrations/` in filename order. That is the only provisioning path that produces the company-scoped schema the CRM relies on. After the owner signs up, use `supabase/bootstrap/first-admin.sql` with the verified owner UUID. Set the authentication sender, URLs and templates as "Authentication e-mail" below describes; a project left on its defaults mails out links to the address it was created with. Google login requires your own Google provider configuration. Keep the service role key on the server only.

Do not use `supabase/bootstrap/fresh-crm.sql`. It predates company workspaces and produces a database with no tenant isolation — its policies let any user holding any role row read, update and delete every lead. It is kept only as a record of the pre-workspace schema. After provisioning a new project, confirm isolation before putting data in it:

```sql
select tablename, policyname, qual from pg_policies
where schemaname = 'public' and tablename = 'leads';
```

Every returned policy must reference `company_id`. If any does not, stop and fix the schema before continuing.

The MCP endpoint is `/mcp`, powered by the standard MCP SDK. Set `CRM_PUBLIC_URL` to the deployed HTTPS origin and enable the Supabase OAuth server with `/oauth/consent` as its authorization path before connecting an AI client. Website intake is available at `/api/public/inbound-lead` using a server-only intake token configured under Settings. The production intake and authenticated MCP endpoint were verified during the 2026-10-02 audit. Authorization in an external AI client must still be tested separately.

Validation: `npx tsc --noEmit`, `npm run test:integrations`, `npm run build`.

## Authentication e-mail

Two kinds of e-mail leave this product and they leave by different roads.

**Team invitations** are ours. The server generates the token and sends the message itself through Resend, from `CRM_INVITATION_FROM` on the verified sender domain. Nothing about them is configured in Supabase.

**Confirm your e-mail address** and **Choose a new password** are sent by Supabase Auth. Those are the ones with settings in the Supabase dashboard, and left at their defaults they go out from a Supabase address, in Supabase's own wording, pointing at whatever Site URL the project was created with. Set all three:

### Sender

Settings → Authentication → SMTP. Until custom SMTP is on, Supabase sends from its own address on shared infrastructure it rate-limits to a handful of messages an hour and documents as being for development, which is not a sender a self-serve sign-up can be built on.

Resend already carries the invitation mail from `send.verkoop.studio`, so that domain is verified and warmed and the same account can carry these:

| Field         | Value                                                             |
| ------------- | ----------------------------------------------------------------- |
| Host          | `smtp.resend.com`                                                 |
| Port          | `465`                                                             |
| Username      | `resend`                                                          |
| Password      | a Resend API key, sending-only, restricted to the verified domain |
| Sender e-mail | `account@send.verkoop.studio`                                     |
| Sender name   | `Verkoop Studio Sales`                                            |

Resend's own SMTP page prints the username and port it expects; take them from there rather than from this table if the two disagree. **Keep click and open tracking off for this domain**, for the same reason the invitation mail needs it off: tracking rewrites every link, and a rewritten confirmation link is a confirmation link a scanner can spend before the person clicks it.

### Addresses

Authentication → URL Configuration.

| Field         | Value                           |
| ------------- | ------------------------------- |
| Site URL      | `https://crm.verkoop.studio`    |
| Redirect URLs | `https://crm.verkoop.studio/**` |

Site URL is the fallback, not a formality. The app asks for `/auth`, `/reset-password` or `/accept-invite` by name, and a redirect that is not on the allow-list is not refused — it is quietly replaced by Site URL. A project still carrying the development Site URL therefore mails out a working link to a machine the reader does not have. Reproduced against the local stack: an allow-listed address survives into the link, one that is not allow-listed comes back as Site URL instead.

### Wording

Authentication → Emails. Paste the matching file from `supabase/templates/` into each template, and put the subject line beside it:

| Template             | File                  | Subject                                               |
| -------------------- | --------------------- | ----------------------------------------------------- |
| Confirm signup       | `confirm-signup.html` | Bevestig je e-mailadres · Verkoop Studio Sales        |
| Reset password       | `reset-password.html` | Kies een nieuw wachtwoord · Verkoop Studio Sales      |
| Magic link           | `magic-link.html`     | Je aanmeldlink · Verkoop Studio Sales                 |
| Invite user          | `invite.html`         | Je bent uitgenodigd · Verkoop Studio Sales            |
| Change email address | `email-change.html`   | Bevestig je nieuwe e-mailadres · Verkoop Studio Sales |

Those files are generated: edit `scripts/build-auth-templates.mjs`, run `npm run mail:build`, and commit both. `tests/auth-templates.test.mjs` fails if the committed HTML and the generator ever disagree, so the dashboard can be re-pasted from the repository at any time and be right.

Each one picks Dutch or English from `language` in the signer-up's `user_metadata`, which the sign-up form writes. An account that has no such key — anything made before this existed — reads as Dutch rather than failing to render.

`supabase/config.toml` holds the same three things for `supabase start`, so a change can be seen in Mailpit on `http://127.0.0.1:54324` before it is pasted into the dashboard. That file is local only: this repository is not linked to the hosted project and nothing pushes it.

## Contract and quote attachments

Apply `supabase/migrations/20260930160000_lead_documents.sql` once to enable the private `lead-documents` bucket. Approved CRM users can upload PDF, Word, PNG, and JPEG files (up to 20 MB) to existing leads. Attachments are visible only to the uploading user and open through 60-second signed links. Server administrators retain administrative storage access. The dedicated Offertes & contracten page and lead details expose this section.

## Team invitations and removing access

Apply `supabase/migrations/20261002100000_team_management.sql` to the existing CRM database before deploying this version. Do **not** rerun the fresh bootstrap on a populated database. Set server-side `CRM_PUBLIC_URL` to the CRM's public HTTPS origin and keep the Supabase service role key server-only.

Under **Settings → Team & ownership**, administrators send a personal invitation by email. Every company uses the same server-side sender; the subject and message name the selected company and the link grants access only to it. Configure `RESEND_API_KEY` (sending-only, restricted to the verified sender domain) and `CRM_INVITATION_FROM` on the server before deployment. Keep Resend click and open tracking disabled for this domain so authentication links are not rewritten. Supabase generates the one-use invite token and enforces its configured expiry. The recipient opens `/accept-invite`, chooses a password, and submits before the token is consumed (link previews do not consume invitations). Tokens live in URL fragments, not query parameters or server request logs. The link that carries this token exists only in the mail to the invited address; it is never returned to the administrator's browser. Settings shows a second link that carries the company invitation alone. That one works for someone who already signs in with the invited address, and it is not persisted in browser storage. For an expired, unused invitation, or a mail that did not arrive, send the invitation again to the same email. One person can create 20 invitations in 24 hours, counted across every company they administer. Confirmed accounts use the normal sign-in flow.

**Remove member** revokes every CRM role, marks their access request declined, and unassigns their leads in one database transaction. Existing sessions lose access through RLS. Auth identity, profile, documents, and activity history remain intact; this is removal from the CRM team, not deletion of historical data or the Supabase identity. Administrators cannot remove themselves. Accounts without roles are not listed as eligible lead owners.

Validation: `npm run test:integrations`, `npx tsc --noEmit`, `npm run build`. Database regressions can be run with `psql -v ON_ERROR_STOP=1 -f tests/team-management.sql` **only against a new disposable local PostgreSQL database**; the script builds a mock Auth schema, loads the bootstrap and migration, and checks direct RPC permissions, access revocation, and history preservation. The hosted invitation lifecycle was verified with temporary accounts on 2026-10-02, including password login, one-use tokens and access revocation.

## Multiple companies

The software operator can create companies under **Settings → Companies**. The sidebar company selector switches between the companies the signed-in person belongs to. Each company has its own leads, activities, imports, member roles, invitations and website token. Company administrators manage only their company; they cannot create other companies or promote themselves to software operator. Removing a member revokes only that company's access and preserves their other memberships and history.

Create a company, then use **Invite a team member** in its settings. The intended recipient automatically receives a personal invitation email. A link with the company invitation alone is also available to copy, for someone who already has an account. New users set a password; existing users sign in with their existing account. Company invitations expire after seven days (the new-account authentication token can expire earlier according to Supabase settings). Creating another invitation for the same email in that company revokes the previous pending link. Pending invitations can also be revoked in Settings. Existing pending invitations are not emailed retroactively. Temporary email errors are retried up to three times with the same invitation ID as the Resend idempotency key. The UI only confirms sending after Resend accepts the message; if delivery acceptance is uncertain, it shows a warning so the administrator can send the invitation again. A new user needs the mail: a copied link cannot set their password. Provider acceptance does not guarantee inbox delivery. Missing mail configuration fails before any invitation or Auth account is created.

### Coordinated production rollout

1. Take and verify a database backup. Review the current `admin` members: the migration preserves these existing trusted administrators as software operators. Future company administrators do not receive that privilege.
2. Apply `supabase/migrations/20261011094705_company_workspaces.sql` to the populated CRM database once. It requires the existing team-management and lead-document migrations. Existing records, roles, history, documents and settings remain attached to **Verkoop Studio** (`00000000-0000-4000-8000-000000000001`). The fresh bootstrap must never run against production.
3. Deploy this application revision immediately after the migration, before creating another company. Older clients remain compatible with basic single-company reads, but the former global invitation and role-write paths are deliberately disabled. Do not roll back to the old application after onboarding another company; use a forward fix or a coordinated restore.
4. Verify existing Verkoop leads, create a test company and invite a controlled test account. Confirm both companies remain isolated before inviting real client teams. Check website intake and document access as well.

For a new empty installation, establish the first administrator with the existing bootstrap instructions **before** applying the company migration. If no administrator exists at migration time, no software operator is created; a database administrator must explicitly assign the verified owner in `crm_private.platform_admins` and their Verkoop membership. There is no public self-promotion endpoint.

The browser sends the selected company on every database and server-function request; PostgreSQL validates current membership rather than trusting the header. Company changes reload the app to discard cached records and drafts. Missing company context is accepted only for an account with exactly one company. Database policies protect all application tables, the legacy contacts table when present, and storage access through the linked lead. Existing attachments retain their uploader-only visibility.

Website intake resolves the destination from a company-specific token and matches duplicate contacts only in that company. The legacy `INBOUND_LEAD_TOKEN` environment fallback is restricted to Verkoop Studio and disabled when its token is rotated. AI connections use the selected company's URL from Settings, `/mcp?company=<id>`. Existing generic `/mcp` connections must be updated for users who now belong to multiple companies.

### Verification

- `npm run test:integrations`
- `npx tsc --noEmit`
- `npm run build`
- `psql -v ON_ERROR_STOP=1 -d crm_company_test -f tests/company-workspaces.sql` against a **disposable local database named exactly `crm_company_test`**. This test recreates its schemas and verifies migration preservation, database-enforced isolation, forged and missing company context, parent/owner checks, member removal, storage visibility, invitation expiry/replacement/revocation, existing-user acceptance, and operator permissions. Never point it at production.

Browser checks used a local synthetic API fixture for company creation, switching and invitation controls; those checks do not establish a successful production rollout or a real Supabase invitation lifecycle.

## Personal website leads

Apply `20261011112632_website_contact_intake.sql` before deploying support for personal leads. The existing intake endpoint accepts `contactType: "person"` with a stable UUID `submissionId` and an email or phone. Company authorization still uses the company-specific intake token. A server-only database RPC atomically matches the person, writes their activity, and records the submission result. Retrying the same ID returns the original response without adding another activity. People with the same name are kept separate; requests for different companies remain isolated. Existing B2B requests keep their current behavior.

Database checks: run `tests/website-contact-intake.sql` only against the disposable local `crm_company_test` database, using the same prerequisites as the company-workspace checks.

## GA4 meetings from the CRM

Apply `supabase/migrations/20261016072038_ga4_crm_meetings.sql` before deploying. Website intake accepts an optional `ga4` object with the Google-generated `clientId` and `sessionId`, stores it through a service-only RPC, and keeps it out of contact notes and browser-readable tables. Intake remains successful if optional analytics storage is unavailable.

A committed transition of an attributed website lead into `meeting` queues `meeting_booked`, once per lead. This covers the board, lead editor and MCP because the database observes the stage update. Unattributed/imported leads and old meetings are not backfilled. The event contains the original browser client ID, a recent session ID when available, and the fixed method `sales_crm`; it never contains contact details, notes, company names or CRM record IDs. Google may limit campaign attribution for meetings long after the original visit.

Delivery uses a private outbox and the `crm-ga4-meetings` database job every minute. Configure a company-specific row in `crm_private.ga4_connections`, store its Measurement Protocol API secret in Supabase Vault under the referenced `secret_name`, validate the payload with Google's `/debug/mp/collect`, and only then set `enabled=true`. The Verkoop target is `G-VRKJP8K3SD`; other companies must not use this connection. Keep all secrets outside source control and browser code.

`submitted` means Google returned HTTP 2xx, not proof that the event appeared in reports. HTTP 429/5xx responses receive up to five attempts; ambiguous network outcomes are held as `uncertain` for manual review instead of blindly retrying. Pending events expire before Google's 72-hour backdating limit. A disabled/missing-secret connection does not send events. Inspect status counts in `crm_private.ga4_outbox` and the cron run history when diagnosing delivery; never print Vault secrets or request URLs containing them.

Validation: `npm run test:integrations`, `tsc --noEmit`, production build, and `tests/ga4-database.sql` (transaction-only rollback test, no external requests). The private tables intentionally have deny-by-default RLS and no client grants. Mark `generate_lead` and `meeting_booked` as key events in GA4 for conversion reporting.

## Calls booked on the website

No migration. A lead the website intake makes gets the next step "Bellen", due today. `next_step_at` is a `date` column, so it holds the Belgian calendar day and no time.

The next step is never part of the write that saves the lead. The lead is inserted with the columns the intake has always written. The next step follows in an update of its own, after the activity and the GA4 identifiers. When the database refuses that update, or does not answer within 4 seconds, the refusal is logged and the answer is still `created`. On 2026-12-11 the first version put `next_step` and `next_step_at` in the insert; production refused the insert and the website showed the visitor an error. This is the B2B intake; a `contactType: "person"` lead is unchanged.

The intake also takes a call from the website's own calendar. Add a `booking` object to the usual body, with the lead's `email`:

```json
{
  "company": "…",
  "email": "…",
  "notes": "Gesprek geboekt: … met …",
  "ga4": { "clientId": "…", "sessionId": "…" },
  "booking": {
    "kind": "booked",
    "start": "2026-12-15T09:00:00.000Z",
    "hostName": "…",
    "hostEmail": "…"
  }
}
```

`kind` is `booked`, `moved` or `cancelled`. `start` is an ISO 8601 time with `Z` or an offset. `hostEmail` is optional: a team member of the company with that address becomes the owner of the lead.

- The lead is matched on its e-mail address inside the company of the intake token, never on the company name. An unknown address makes a new lead.
- `booked` and `moved` set the next step to "Kennismaking met" the host with the time of the call, on the day of the call. A lead in `new`, `contacted`, `engaged` or `lost` moves to `meeting`. A lead in `proposal` or `won` keeps its stage.
- `cancelled` puts a lead in `meeting` back in `new` with "Bellen" due today. A lead in `won` or `lost` is left alone.
- `notes` goes in the lead's note and in an activity. Without `notes` the CRM writes the line itself, in Belgian time.
- The answer is `{ status: "created" | "matched", leadId, booking, stage, nextStepSaved }`. `nextStepSaved` is `false` when the database refused the next step, and `null` when the booking does not change it.

A booking is written in separate steps, in this order: the lead when the address is unknown, the note, the stage when it changes, the activity, the next step, the owner. The lookup and the first four writes can fail the request with a 500. The next step and the owner cannot.

`meeting_booked` is still queued by the database, on the change to `meeting`. A moved call does not change the stage, so it is not sent again. It is sent once per lead: a new call after a cancelled one does not send it a second time. A lead that the booking itself makes needs the `ga4` object in the same request, or there is nothing to send.

No screen of the CRM reads `next_step` or `next_step_at` yet, so these values are stored and not shown.

Every database error of the intake is written to the server log with `console.error`, as one line: `[inbound-lead] database error {"step":…,"message":…,"code":…,"details":…,"hint":…}`. The lead's own fields and the intake token are taken out of that line. A next step or an owner that was saved logs `[inbound-lead] saved: next step`.

Validation: `npm run test:integrations` (`tests/inbound-enquiry.test.mjs`, `tests/inbound-booking.test.mjs`), `tsc --noEmit` and the production build. The tests use a stand-in database that refuses every write with `next_step` or `next_step_at`. Not yet run against a real database.

## Current reporting export

`GET /api/integrations/current/export` lets the Current marketing dashboard read lead counts and stages, server-to-server. It needs no migration: the per-company token is stored in `app_settings` under `current_export_token`. Admins create, copy and rotate it, and copy the Workspace ID, in Settings → **Website requests** → **Current (marketing dashboard)**. Rotating the token immediately disables the old one.

The request must send `Authorization: Bearer <64 hex characters>`. The token alone selects the company, and a malformed or unknown token returns 401. Without the server-side Supabase configuration the endpoint returns 503, and other methods return 405. Responses use `Cache-Control: no-store`, are never redirected, and contain schema version 1 with workspace, currency, timezone and up to 1000 of the newest leads (including soft-deleted leads with `deletedAt`). If there are more, `complete` is `false`. Each lead carries id, creation time, stage, value, source, campaign, category label, and the three contact fields `contactName`, `contactEmail` and `companyName` (every text field capped at 200 characters). The contact fields are optional and are `null` when the lead has nothing in them. Nothing else about a person travels: no phone number, no address, no notes and no LinkedIn URL. This export carried no personal data before 11 November 2026; adding these three was a deliberate decision so that Current's lead table can name a company and a person, and widening it further is a decision about personal data rather than a change of columns.

Validation: `npm run test:integrations` (`tests/current-export.test.mjs`), `npx tsc --noEmit`, `npm run build`.

## Studio accounts endpoint

`GET /api/integrations/studio/accounts` tells Verkoop Studio's own admin page how many accounts the CRM has. That page is `/admin` in Verkoop Studio Performance, and it asks server to server. `src/lib/studio-accounts.ts` holds the contract.

It is the one place that reads across every company, so it is narrow on purpose. It sends:

- totals: people with a login, companies, memberships, leads that are not deleted, open invitations, pending access requests;
- new accounts and new companies per month, for the last 12 months (UTC);
- per company: id, name, creation date, member count, lead count, pricing tier and the date of its last lead. The newest 200 companies are listed; the totals count all of them.

Nothing about a person leaves: no email, no name, no lead. Every statement is a read.

Access is one secret, `STUDIO_ACCOUNTS_TOKEN` (64 hex characters), sent as `Authorization: Bearer <token>`. Performance holds the same value as `CRM_STUDIO_TOKEN`. The token belongs to no company and is not stored in the database, so no company administrator can read or mint it. Make it with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`, set it as a server variable on both, and never commit it.

| Answer | When                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------- |
| `200`  | The token matches.                                                                                            |
| `401`  | No token, or another one. The database is not read.                                                           |
| `503`  | `STUDIO_ACCOUNTS_TOKEN` is not set or not 64 hex characters, the database keys are missing, or a read failed. |
| `405`  | Any method but `GET` or `HEAD`.                                                                               |

Tests: `tests/studio-accounts.test.mjs`.
