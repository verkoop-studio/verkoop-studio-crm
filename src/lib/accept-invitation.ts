import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../integrations/supabase/types";

export interface InvitationProgress {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export async function finishInvitation(
  client: SupabaseClient<Database>,
  token: string,
  password: string,
  confirmation: string,
  progress: InvitationProgress,
  companyToken?: string,
) {
  if (!token) throw new Error("Open the full link from your invitation email.");
  if (password.length < 12 || password !== confirmation) {
    throw new Error("Use at least 12 characters and type the same password twice.");
  }
  // Remember only which authenticated user verified this link, never the invite token.
  // This allows retrying after a network/password-policy error or a page reload.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const key = `crm-invite:${Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")}`;
  let userId = progress.getItem(key);
  if (!userId) {
    const { data, error } = await client.auth.verifyOtp({ token_hash: token, type: "invite" });
    if (error || !data.user || !data.session) {
      if (
        error &&
        (error.status === 0 ||
          (error.status ?? 0) >= 500 ||
          error.name === "AuthRetryableFetchError")
      ) {
        throw new Error(
          "The connection dropped. Open the same link again.",
        );
      }
      throw new Error(
        "This invitation has expired or was already used. Ask your admin for a new link, or sign in if you already set a password.",
      );
    }
    userId = data.user.id;
    progress.setItem(key, userId);
  }
  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError || auth.user?.id !== userId) {
    throw new Error(
      "Your session changed or expired. Sign in with your own account, or ask your admin.",
    );
  }
  if (companyToken) {
    const { error } = await client.rpc("accept_company_invitation", { _token: companyToken });
    if (error) throw new Error(error.message);
  }
  const { data: roles, error: roleError } = await client.rpc("list_my_companies");
  if (roleError) throw new Error("We could not check your access. Try again.");
  if (!roles?.length)
    throw new Error(
      "This invitation no longer gives access. Ask your admin.",
    );
  const { error: passwordError } = await client.auth.updateUser({ password });
  if (passwordError) throw new Error(passwordError.message);
  progress.removeItem(key);
  return userId;
}
