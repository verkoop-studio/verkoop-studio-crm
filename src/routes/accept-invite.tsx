import { rememberCompany, resetCompanyContext } from "@/lib/company-context";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { supabase, isDatabaseConfigured } from "@/integrations/supabase/client";
import { finishInvitation, type InvitationProgress } from "@/lib/accept-invitation";
import { AuthPage, AuthHead } from "@/components/auth/auth-page";
import { PageLoader } from "@/components/auth/page-loader";
import {
  EMAIL_PATTERN,
  EyeButton,
  PASSWORD_MIN,
  PASSWORD_SHORT,
  PasswordMeter,
  RoleChip,
  roleLabel,
} from "@/components/auth/auth-parts";
import { Field } from "@/components/bencho/field";
import { Check } from "@/components/kit/icons";

export const Route = createFileRoute("/accept-invite")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Accept invitation | Sales CRM" },
      { name: "referrer", content: "no-referrer" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AcceptInvite,
});

/** Who sent the invitation, to which company, as what: read from the link when it carries them. */
type Invitation = { by?: string | undefined; company?: string | undefined; role?: string | undefined };
type Joined = { company: string; role?: string | undefined };

function AcceptInvite() {
  const [token, setToken] = useState("");
  const [companyToken, setCompanyToken] = useState("");
  const [invitation, setInvitation] = useState<Invitation>({});
  const [existingAccount, setExistingAccount] = useState(false);
  const newAccount = Boolean(token) && !existingAccount;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [shown, setShown] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [currentEmail, setCurrentEmail] = useState<string>();
  const [ready, setReady] = useState(false);
  const [joined, setJoined] = useState<Joined>();
  const memory = useRef(new Map<string, string>());
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const still = useReducedMotion() ?? false;

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    setToken(fragment.get("token_hash") ?? "");
    setCompanyToken(fragment.get("company_invite") ?? "");
    const clean = (value: string | null) => value?.trim().slice(0, 120) || undefined;
    setInvitation({
      by: clean(fragment.get("invited_by")),
      company: clean(fragment.get("company")),
      role: roleLabel(fragment.get("role")),
    });
    resetCompanyContext();
    setReady(true);
    if (isDatabaseConfigured) {
      void supabase.auth.getUser().then(({ data }) => setCurrentEmail(data.user?.email));
    }
  }, []);

  async function accept(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (newAccount) {
      if (password.length < PASSWORD_MIN) return setError(PASSWORD_SHORT);
      if (password !== confirm) return setError("The passwords don't match.");
    } else if (!currentEmail) {
      if (!EMAIL_PATTERN.test(email.trim()))
        return setError("Enter the email the invitation was sent to.");
      if (!password) return setError("Enter your password.");
    }
    setBusy(true);
    try {
      const progress: InvitationProgress = {
        getItem: (key) => {
          try {
            return sessionStorage.getItem(key) ?? memory.current.get(key) ?? null;
          } catch {
            return memory.current.get(key) ?? null;
          }
        },
        setItem: (key, value) => {
          memory.current.set(key, value);
          try {
            sessionStorage.setItem(key, value);
          } catch {
            /* In-memory retry still works when storage is blocked. */
          }
        },
        removeItem: (key) => {
          memory.current.delete(key);
          try {
            sessionStorage.removeItem(key);
          } catch {
            /* Storage may be blocked. */
          }
        },
      };
      if (newAccount) {
        await finishInvitation(
          supabase,
          token,
          password,
          confirm,
          progress,
          companyToken || undefined,
        );
      } else if (!currentEmail) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          throw new Error(
            signInError.message === "Invalid login credentials"
              ? "That email and password don't match."
              : signInError.message,
          );
        }
      }
      let companyId: string | undefined;
      if (companyToken) {
        const { data, error: joinError } = await supabase.rpc("accept_company_invitation", {
          _token: companyToken,
        });
        if (joinError) throw new Error(joinError.message);
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) throw new Error("Sign in again.");
        rememberCompany(auth.user.id, data);
        companyId = data;
      }
      window.history.replaceState(null, "", window.location.pathname);
      setPassword("");
      setConfirm("");
      queryClient.clear();
      // What you joined, for the ready screen: read back from your own access, not from the link.
      const { data: companies } = await supabase.rpc("list_my_companies");
      const company = companies?.find((c) => c.id === companyId) ?? companies?.[0];
      setJoined({
        company: company?.name ?? invitation.company ?? "Your company",
        role: roleLabel(company?.role) ?? invitation.role,
      });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "The invitation couldn't be accepted. Try again.",
      );
    } finally {
      // Verification may switch identities even when the password step needs a retry.
      queryClient.clear();
      setBusy(false);
    }
  }

  if (!ready) return <PageLoader label="Opening your invitation" />;

  if (joined) {
    const initial = joined.company.trim().charAt(0).toUpperCase() || "S";
    return (
      <AuthPage>
        <div className="account-form">
          <AuthHead title="You're in" />
          <div className="bw-ready">
            <div className="bw-ready-hero">
              <span className="bw-ready-logo" aria-hidden="true">
                {initial}
                <span className="bw-ready-tick">
                  <Check size={14} />
                </span>
              </span>
              <div className="bw-ready-say">
                {joined.role && <span className="bw-ready-eyebrow">{joined.role}</span>}
                <h3>{joined.company}</h3>
                <p>{joined.role ? `You joined as ${joined.role.toLowerCase()}.` : "You joined the team."}</p>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="c-button primary full-width"
            onClick={() => navigate({ to: "/leads", replace: true })}
          >
            Start here
          </button>
        </div>
      </AuthPage>
    );
  }

  if (!isDatabaseConfigured || (!token && !companyToken))
    return (
      <AuthPage>
        <div className="account-form">
          <AuthHead
            title={isDatabaseConfigured ? "This link is incomplete" : "Not set up yet"}
            intro={
              isDatabaseConfigured
                ? "Open the full link from your invitation email."
                : "This workspace has no database yet. Contact your admin."
            }
          />
          <div className="auth-links">
            <Link to="/auth" className="auth-text-button">
              Go to sign in
            </Link>
          </div>
        </div>
      </AuthPage>
    );

  const { by, company, role } = invitation;
  const instruction = newAccount
    ? "Choose a password to accept."
    : currentEmail
      ? ""
      : "Sign in with the email the invitation was sent to.";

  return (
    <AuthPage fine={<>This link is personal. Don't forward it.</>}>
      <form className="account-form" onSubmit={accept} noValidate>
        <AuthHead
          key={`head-${newAccount}`}
          title={company ? `Join ${company}` : "Accept your invitation"}
          intro={
            <>
              {by ? <><strong>{by}</strong> invited you</> : "You're invited"}
              {company ? <> to <strong>{company}</strong></> : null}
              {role ? <> as <RoleChip>{role}</RoleChip></> : null}
              {"."}
              {instruction ? ` ${instruction}` : null}
            </>
          }
        />
        <motion.div layout={!still} transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }} className="ob-card auth-card">
          <div key={`fields-${newAccount}`} className="auth-fields">
            {currentEmail && (
              <p className="auth-note">
                Signed in as <strong>{currentEmail}</strong>.{" "}
                {newAccount
                  ? "Accepting switches to the invited account."
                  : "Your other companies stay available."}
              </p>
            )}
            {!newAccount && !currentEmail && (
              <Field label="Email">
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={busy}
                  spellCheck={false}
                />
              </Field>
            )}
            {(newAccount || !currentEmail) && (
              <Field
                label={newAccount ? "New password" : "Password"}
                after={<EyeButton shown={shown} onToggle={() => setShown(!shown)} />}
              >
                <input
                  name="password"
                  type={shown ? "text" : "password"}
                  autoComplete={newAccount ? "new-password" : "current-password"}
                  required
                  minLength={newAccount ? PASSWORD_MIN : undefined}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                  aria-describedby={newAccount ? "invite-password-hint" : undefined}
                />
              </Field>
            )}
            {newAccount && (
              <>
                <PasswordMeter value={password} id="invite-password-hint" />
                <Field label="Repeat password">
                  <input
                    name="confirm"
                    type={shown ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={PASSWORD_MIN}
                    maxLength={128}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    disabled={busy}
                  />
                </Field>
              </>
            )}
            {!newAccount && currentEmail && (
              <button
                type="button"
                className="c-button full-width"
                disabled={busy}
                onClick={async () => {
                  await supabase.auth.signOut();
                  queryClient.clear();
                  setCurrentEmail(undefined);
                }}
              >
                Use a different account
              </button>
            )}
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="c-button primary full-width" disabled={busy}>
              {busy ? "Joining…" : "Accept invitation"}
            </button>
          </div>
        </motion.div>
        <div className="auth-links">
          {companyToken && token && !existingAccount ? (
            <button
              type="button"
              className="auth-text-button"
              disabled={busy}
              onClick={() => {
                setExistingAccount(true);
                setPassword("");
                setConfirm("");
                setError("");
              }}
            >
              I already have an account
            </button>
          ) : !newAccount && !currentEmail ? (
            <Link to="/auth" className="auth-text-button">
              Forgot your password?
            </Link>
          ) : (
            <Link to="/auth" className="auth-text-button">
              Go to sign in
            </Link>
          )}
        </div>
      </form>
    </AuthPage>
  );
}
