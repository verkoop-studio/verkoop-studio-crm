import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { supabase, isDatabaseConfigured } from "@/integrations/supabase/client";
import { useLanguage } from "@/hooks/use-language";
import { GoogleMark, passwordStrength } from "@/components/AuthSplit";
import { Field } from "@/components/bencho/field";
import { ArrowRight, Eye, EyeOff } from "@/components/kit/icons";
import { CompanyPreview, OnboardShell } from "@/components/onboarding/ob-shell";
import { FREE_LEADS } from "@/lib/billing";
import { writeDraft } from "@/lib/onboarding";

export const Route = createFileRoute("/onboarding/account")({
  head: () => ({ meta: [{ title: "Create your workspace | Sales" }] }),
  component: Account,
});

/* Step 1. The account, before anything is asked about the company. */
function Account() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<"confirm" | "exists" | string | null>(null);
  const [error, setError] = useState("");
  const strength = passwordStrength(password);
  const { language } = useLanguage();

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!isDatabaseConfigured) {
      setError("No database is configured for this build.");
      return;
    }
    if (!name.trim()) return setError("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter your work email.");
    if (password.length < 12) return setError("Use at least 12 characters for your password.");
    setBusy(true);
    setBlocked(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        // The confirmation mail is a Go template that reads `language` back out
        // of user_metadata (scripts/build-auth-templates.mjs), so the mail
        // arrives in the language this form was being read in. Without it,
        // every mail is Dutch no matter who signed up.
        // `self_signup` is what tells the rest of the app that nobody is
        // approving this account: see routeWithoutWorkspace.
        data: { full_name: name, language, self_signup: true },
      },
    });
    if (error) {
      setBusy(false);
      // A project with address enumeration left on says so here instead of
      // through the empty-identities answer below. Same situation, same panel.
      if (error.code === "user_already_exists" || error.code === "email_exists") {
        setBlocked("exists");
        return;
      }
      setError(error.message);
      return;
    }

    /*
     * Everything below is about one question: did this leave us with a session?
     *
     * It used to not ask. The sign-in ran, its result was thrown away, and the
     * rest of the set-up happened signed out — which nothing notices until the
     * last screen, where opening the workspace needs a session and Postgres
     * refuses the call. Four steps of someone's time, then a privilege error.
     */

    // Supabase returns a user with no identities when the address already has
    // an account, rather than saying so and confirming who has one.
    if (data.user && data.user.identities?.length === 0) {
      setBusy(false);
      setBlocked("exists");
      return;
    }

    if (!data.session) {
      const signIn = await supabase.auth.signInWithPassword({ email, password });
      if (!signIn.data.session) {
        setBusy(false);
        // A project that confirms addresses by email cannot sign anyone in
        // until they click the link, and says so in a code worth reading.
        setBlocked(
          signIn.error?.code === "email_not_confirmed"
            ? "confirm"
            : (signIn.error?.message ?? "confirm"),
        );
        return;
      }
    }

    setBusy(false);
    writeDraft({ fullName: name, email, startedAt: new Date().toISOString() });
    navigate({ to: "/onboarding/company" });
  };

  const [google, setGoogle] = useState(false);
  useEffect(() => {
    void fetch(`${import.meta.env["VITE_SUPABASE_URL"]}/auth/v1/settings`, {
      headers: { apikey: import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((settings: { external?: { google?: boolean } } | null) => setGoogle(settings?.external?.google === true))
      .catch(() => setGoogle(false));
  }, []);

  return (
    <OnboardShell
      step={1}
      title="Create your account"
      intro={`Free up to ${FREE_LEADS} leads. No card.`}
      preview={<CompanyPreview step={1} person={name.trim() || undefined} />}
      fine={
        <>
          Joining a company that already uses Sales?{" "}
          <Link to="/request-access" className="auth-text-button">
            Ask them for an account
          </Link>
        </>
      }
    >
      <form className="auth-fields ob-account" onSubmit={submit} noValidate>
        {google && (
          <>
            <button
              type="button"
              className="c-button full-width auth-google"
              onClick={() =>
                void supabase.auth.signInWithOAuth({
                  provider: "google",
                  options: { redirectTo: `${window.location.origin}/onboarding/company` },
                })
              }
            >
              <GoogleMark />
              Continue with Google
            </button>
            <div className="bw-or">
              <b>or</b>
            </div>
          </>
        )}
        <Field label="Your name">
          <input name="name" autoComplete="name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Work email">
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            spellCheck={false}
          />
        </Field>
        <Field
          label="Password"
          after={
            <button
              type="button"
              className="c-field-eye"
              data-show={shown}
              aria-label={shown ? "Hide password" : "Show password"}
              aria-pressed={shown}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => setShown(!shown)}
            >
              <Eye size={16} aria-hidden="true" />
              <EyeOff size={16} aria-hidden="true" />
            </button>
          }
        >
          <input
            name="password"
            type={shown ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="password-hint"
          />
        </Field>
        <div className="ob-strength" aria-hidden={!password}>
          <span className="ob-strength-bar">
            <motion.b animate={{ width: strength.width }} style={{ background: strength.ink }} transition={{ duration: 0.3 }} />
          </span>
          <span id="password-hint" style={{ color: password ? strength.ink : undefined }}>
            {strength.label || "At least 12 characters; 15 or more is stronger."}
          </span>
        </div>
        {(blocked || error) && (
          <div className="auth-error" role="alert">
            <strong>
              {error
                ? error
                : blocked === "exists"
                  ? "That address already has an account."
                  : blocked === "confirm"
                    ? "Confirm your email address first."
                    : "We could not sign you in."}
            </strong>
            {!error && (
              <span>
                {blocked === "exists"
                  ? " Sign in with it instead."
                  : blocked === "confirm"
                    ? ` We sent a link to ${email}. Open it, then sign in and your set-up carries on.`
                    : ` ${blocked}`}{" "}
                <Link to="/auth">Go to sign in</Link>
              </span>
            )}
          </div>
        )}
        <div className="bw-foot">
          <span className="c-muted small">
            By continuing you agree to the <a href="https://verkoop.studio/terms">terms</a> and the{" "}
            <a href="https://verkoop.studio/privacy">privacy statement</a>.
          </span>
          <span className="bw-foot-end">
            <button type="submit" className="c-button primary ob-next" disabled={busy}>
              {busy ? "Creating your account…" : "Continue"}
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </span>
        </div>
      </form>
    </OnboardShell>
  );
}
