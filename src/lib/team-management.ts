import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../integrations/supabase/types";

export function invitationUrl(publicUrl: string | undefined, token?: string) {
  if (!publicUrl) throw new Error("Stel CRM_PUBLIC_URL in op het publieke adres van de CRM.");
  const url = new URL(publicUrl);
  if (
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) ||
    url.username ||
    url.password
  ) {
    throw new Error("CRM_PUBLIC_URL moet een veilig HTTPS-adres zijn.");
  }
  const invite = new URL("/accept-invite", url.origin);
  if (token) invite.hash = new URLSearchParams({ token_hash: token }).toString();
  return invite.toString();
}

export async function assertTeamAdmin(client: SupabaseClient<Database>, userId: string) {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Alleen beheerders kunnen gebruikers beheren.");
}

/** Invitations one person may create in 24 hours, counted across every company they manage. */
export const DAILY_INVITATION_LIMIT = 20;

// Anyone can sign up and administer a workspace of their own, and every invitation sends a
// mail in our name. The count spans companies, so a new workspace does not reset it, and it
// includes revoked and replaced invitations, so re-inviting one address is counted too.
async function assertInvitationAllowance(admin: SupabaseClient<Database>, actorId: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await admin
    .from("company_invitations")
    .select("id", { count: "exact", head: true })
    .eq("invited_by", actorId)
    .gte("created_at", since);
  if (error || typeof count !== "number")
    throw new Error("Uitnodigingen kunnen nu niet worden gecontroleerd. Probeer later opnieuw.");
  if (count >= DAILY_INVITATION_LIMIT)
    throw new Error(
      `Je hebt vandaag al ${DAILY_INVITATION_LIMIT} uitnodigingen verstuurd. Probeer het morgen opnieuw.`,
    );
}

/**
 * Returns two links. `mailUrl` may carry a sign-in token for a new account: it goes into the
 * mail to the invited address and nowhere else, never to the browser of the person inviting.
 * `shareUrl` carries the company invitation alone, which the database accepts only from a
 * signed-in account with that confirmed address, so the inviter may see and forward it.
 */
export async function inviteMember(
  client: SupabaseClient<Database>,
  admin: SupabaseClient<Database>,
  actorId: string,
  input: {
    email: string;
    fullName: string;
    role: "admin" | "team_leader" | "rep";
    team?: string | undefined;
  },
  publicUrl: string | undefined,
) {
  await assertTeamAdmin(client, actorId);
  const redirectTo = invitationUrl(publicUrl);
  await assertInvitationAllowance(admin, actorId);
  // Generate without Supabase sending: our company email includes both invitation tokens.
  const { data, error } = await admin.auth.admin.generateLink({
    type: "invite",
    email: input.email,
    options: { redirectTo, data: { full_name: input.fullName } },
  });
  const existingAccount =
    error &&
    (error.code === "email_exists" ||
      error.code === "user_already_exists" ||
      /already.*registered|already.*exists/i.test(error.message));
  if (error && !existingAccount) {
    if (error.status === 429)
      throw new Error("Er zijn te veel aanvragen tegelijk. Wacht even en probeer opnieuw.");
    throw new Error(error.message);
  }
  if (!existingAccount && (!data.user?.id || !data.properties?.hashed_token))
    throw new Error("Uitnodiging kon niet worden aangemaakt.");
  const { data: invitation, error: setupError } = await client.rpc("invite_company_member", {
    _email: input.email,
    _full_name: input.fullName,
    _team: input.team || "",
    _role: input.role,
  });
  if (setupError) throw new Error(setupError.message);
  if (
    !invitation ||
    typeof invitation !== "object" ||
    Array.isArray(invitation) ||
    typeof invitation["id"] !== "string" ||
    typeof invitation["token"] !== "string"
  )
    throw new Error("Uitnodiging kon niet worden aangemaakt.");
  const link = (accountToken?: string) => {
    const url = new URL(invitationUrl(publicUrl));
    const fragment = new URLSearchParams({ company_invite: invitation["token"] as string });
    if (accountToken) fragment.set("token_hash", accountToken);
    url.hash = fragment.toString();
    return url.toString();
  };
  return {
    id: invitation["id"],
    email: input.email,
    mailUrl: link(existingAccount ? undefined : data.properties!.hashed_token),
    shareUrl: link(),
  };
}

export async function removeMember(
  client: SupabaseClient<Database>,
  actorId: string,
  userId: string,
) {
  await assertTeamAdmin(client, actorId);
  if (actorId === userId) throw new Error("Je kunt jezelf niet verwijderen.");
  const { error } = await client.rpc("remove_crm_member", { _user_id: userId });
  if (error) throw new Error(error.message);
  return { ok: true };
}
