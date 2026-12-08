import test from "node:test";
import assert from "node:assert/strict";
import {
  DAILY_INVITATION_LIMIT,
  invitationUrl,
  inviteMember,
  removeMember,
} from "../src/lib/team-management.ts";

const input = { email: "colleague@example.com", fullName: "Colleague", role: "rep" };
function clients({
  isAdmin = true,
  checkError = null,
  setupError = null,
  generateError = null,
  invitedToday = 0,
  countError = null,
} = {}) {
  const calls = [];
  const client = {
    rpc: async (name, args) => {
      calls.push([name, args]);
      return name === "has_role"
        ? { data: isAdmin, error: checkError }
        : { data: { id: "invitation", token: "company-secret" }, error: setupError };
    },
  };
  const admin = {
    from: (table) => ({
      select: (columns, options) => ({
        eq: (key, value) => ({
          gte: async (column, since) => {
            calls.push(["allowance", { table, columns, options, key, value, column, since }]);
            return { count: countError ? null : invitedToday, error: countError };
          },
        }),
      }),
    }),
    auth: {
      admin: {
        generateLink: async (args) => {
          calls.push(["generateLink", args]);
          return {
            data: { user: { id: "invited" }, properties: { hashed_token: "secret-token" } },
            error: generateError,
          };
        },
      },
    },
  };
  return { client, admin, calls };
}

test("invite tokens stay in the fragment on the configured CRM origin", () => {
  const url = new URL(invitationUrl("https://crm.example.com/path?x=1", "token&value"));
  assert.equal(url.pathname, "/accept-invite");
  assert.equal(url.search, "");
  assert.equal(new URLSearchParams(url.hash.slice(1)).get("token_hash"), "token&value");
  for (const invalid of [
    undefined,
    "http://crm.example.com",
    "javascript:alert(1)",
    "https://user:pass@example.com",
  ]) {
    assert.throws(() => invitationUrl(invalid));
  }
  assert.match(invitationUrl("http://localhost:5173"), /^http:\/\/localhost:5173/);
});
test("non-admins cannot generate invitations or remove people", async () => {
  const { client, admin, calls } = clients({ isAdmin: false });
  await assert.rejects(
    inviteMember(client, admin, "rep", input, "https://crm.example.com"),
    /beheerders/,
  );
  await assert.rejects(removeMember(client, "rep", "other"), /beheerders/);
  assert.deepEqual(
    calls.map((c) => c[0]),
    ["has_role", "has_role"],
  );
});
test("auth check failures fail closed", async () => {
  const { client, admin, calls } = clients({ checkError: { message: "offline" } });
  await assert.rejects(
    inviteMember(client, admin, "owner", input, "https://crm.example.com"),
    /offline/,
  );
  assert.equal(calls.length, 1);
});
test("invite returns a company-specific link only after invitation persistence succeeds", async () => {
  const { client, admin, calls } = clients();
  const result = await inviteMember(client, admin, "owner", input, "https://crm.example.com");
  assert.deepEqual(
    calls.map((c) => c[0]),
    ["has_role", "allowance", "generateLink", "invite_company_member"],
  );
  assert.equal(calls[2][1].type, "invite");
  assert.equal(calls[2][1].password, undefined);
  assert.deepEqual(calls[3][1], {
    _email: "colleague@example.com",
    _full_name: "Colleague",
    _team: "",
    _role: "rep",
  });
  const mailed = new URLSearchParams(new URL(result.mailUrl).hash.slice(1));
  assert.equal(mailed.get("token_hash"), "secret-token");
  assert.equal(mailed.get("company_invite"), "company-secret");
  const shared = new URLSearchParams(new URL(result.shareUrl).hash.slice(1));
  assert.equal(shared.has("token_hash"), false);
  assert.equal(shared.get("company_invite"), "company-secret");
  assert.equal(result.url, undefined);
});
test("the daily allowance counts one person's invitations across every company", async () => {
  const { client, admin, calls } = clients({ invitedToday: DAILY_INVITATION_LIMIT - 1 });
  await inviteMember(client, admin, "owner", input, "https://crm.example.com");
  const query = calls[1][1];
  assert.equal(query.table, "company_invitations");
  assert.deepEqual(query.options, { count: "exact", head: true });
  assert.deepEqual([query.key, query.value, query.column], ["invited_by", "owner", "created_at"]);
  const age = Date.now() - Date.parse(query.since);
  assert.ok(age >= 24 * 60 * 60 * 1000 && age < 24 * 60 * 60 * 1000 + 5000);
});
test("a spent or unreadable allowance stops before an account or invitation exists", async () => {
  for (const [option, message] of [
    [{ invitedToday: DAILY_INVITATION_LIMIT }, /al 20 uitnodigingen/],
    [{ invitedToday: DAILY_INVITATION_LIMIT + 5 }, /al 20 uitnodigingen/],
    [{ countError: { message: "private database detail" } }, /niet worden gecontroleerd/],
  ]) {
    const { client, admin, calls } = clients(option);
    await assert.rejects(
      inviteMember(client, admin, "owner", input, "https://crm.example.com"),
      message,
    );
    assert.deepEqual(
      calls.map((c) => c[0]),
      ["has_role", "allowance"],
    );
  }
});
test("missing public URL prevents creating even an auth account", async () => {
  const { client, admin, calls } = clients();
  await assert.rejects(inviteMember(client, admin, "owner", input, undefined), /CRM_PUBLIC_URL/);
  assert.equal(calls.length, 1);
});
test("provider and provisioning errors do not expose an invitation or delete accounts", async () => {
  for (const option of [
    { generateError: { message: "exists" } },
    { setupError: { message: "migration required" } },
  ]) {
    const { client, admin } = clients(option);
    await assert.rejects(
      inviteMember(client, admin, "owner", input, "https://crm.example.com"),
      /exists|migration required/,
    );
  }
});
test("self-removal never reaches the database mutation", async () => {
  const { client, calls } = clients();
  await assert.rejects(removeMember(client, "owner", "owner"), /jezelf/);
  assert.equal(calls.length, 1);
});
test("member removal uses the atomic access-revocation function and propagates errors", async () => {
  const { client, calls } = clients();
  assert.deepEqual(await removeMember(client, "owner", "rep"), { ok: true });
  assert.deepEqual(calls[1], ["remove_crm_member", { _user_id: "rep" }]);
  await assert.rejects(
    removeMember(clients({ setupError: { message: "already removed" } }).client, "owner", "rep"),
    /already removed/,
  );
});

test("existing accounts get a company invitation without a login token or password reset", async () => {
  const { client, admin, calls } = clients({
    generateError: { code: "email_exists", message: "User already registered" },
  });
  const result = await inviteMember(client, admin, "owner", input, "https://crm.example.com");
  assert.equal(result.mailUrl, result.shareUrl);
  const fragment = new URLSearchParams(new URL(result.mailUrl).hash.slice(1));
  assert.equal(fragment.has("token_hash"), false);
  assert.equal(fragment.get("company_invite"), "company-secret");
  assert.deepEqual(
    calls.map((c) => c[0]),
    ["has_role", "allowance", "generateLink", "invite_company_member"],
  );
});
