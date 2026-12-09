import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, isDatabaseConfigured } from "@/integrations/supabase/client";
import { safeNext } from "@/lib/auth-redirect";
import { routeWithoutWorkspace } from "@/lib/onboarding";
import { GoogleMark } from "@/components/AuthSplit";
import { AuthPage, AuthHead } from "@/components/auth/auth-page";
import { PageLoader } from "@/components/auth/page-loader";
import { Field } from "@/components/bencho/field";
import { ArrowRight, Building2, Eye, EyeOff } from "@/components/kit/icons";
import { motion, useReducedMotion } from "motion/react";
import { FREE_LEADS } from "@/lib/billing";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in | Sales" },
      { name: "description", content: "Sign in to the Verkoop Studio sales workspace." },
      { property: "og:title", content: "Sign in | Sales" },
      { property: "og:type", content: "website" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { next?: string | undefined } =>
    typeof search["next"] === "string" ? { next: search["next"] } : {},
  component: () => (isDatabaseConfigured ? <SignIn /> : <NoDatabase />),
});

function NoDatabase() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-8">
      <div className="panel max-w-lg p-8">
        <h1 className="text-[20px] font-bold tracking-normal text-ink-strong">
          This workspace is still being set up
        </h1>
        <p className="mt-3 text-[13px] leading-[1.6] text-body">
          No database is configured for this build, so there is nothing to sign in to yet. Once it
          is connected, this is where you come in.
        </p>
      </div>
    </main>
  );
}

/*
 * Signing in is its own page now, and so is asking for an account.
 *
 * They used to be one form with a toggle, which made "create an account" look
 * like something you could just do — when in fact an account is given out by
 * an admin at your own company. The two doors at the foot of this page are
 * deliberately not alike: one is a sentence, the other is a panel, because
 * they lead to completely different places.
 */
function SignIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { next } = Route.useSearch();
  const redirectTo = safeNext(next);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(false);

  const { data: googleEnabled = false } = useQuery({
    queryKey: ["auth", "google-enabled"],
    staleTime: 5 * 60 * 1000,
    queryFn: async ({ signal }) => {
      const response = await fetch(`${import.meta.env["VITE_SUPABASE_URL"]}/auth/v1/settings`, {
        signal,
        headers: { apikey: import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] },
      });
      if (!response.ok) throw new Error("Could not load sign-in providers");
      const settings = (await response.json()) as { external?: { google?: boolean } };
      return settings.external?.google === true;
    },
  });

  const [checking, setChecking] = useState(true);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        setChecking(false);
        return;
      }
      if (redirectTo) window.location.href = redirectTo;
      else navigate({ to: "/dashboard" });
    });
  }, [navigate, redirectTo]);

  const afterAuth = async () => {
    await queryClient.invalidateQueries();
    if (redirectTo) {
      window.location.href = redirectTo;
      return;
    }
    const { data: companies } = await supabase.rpc("list_my_companies");
    if (companies && companies.length > 0) {
      navigate({ to: "/dashboard" });
      return;
    }
    // No workspace is not one situation. Someone who signed themselves up is
    // picking up a set-up they were interrupted in; only someone who asked an
    // administrator for access is actually waiting.
    const { data: auth } = await supabase.auth.getUser();
    navigate({ to: routeWithoutWorkspace(auth.user) });
  };

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const still = useReducedMotion() ?? false;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (mode === "forgot") return sendReset();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      setError(error.message === "Invalid login credentials" ? "That email and password don't match." : error.message);
      return;
    }
    await afterAuth();
  };

  const google = async () => {
    const callback = new URL("/auth", window.location.origin);
    if (redirectTo) callback.searchParams.set("next", redirectTo);
    const result = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    if (result.error) setError("Google sign-in failed. Try your email instead.");
  };

  const sendReset = async () => {
    if (!email.trim()) {
      setError("Enter your work email first.");
      return;
    }
    setResetting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setResetting(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(email.trim());
  };

  const go = (next: "login" | "forgot") => {
    setMode(next);
    setError("");
    setSent("");
    setPassword("");
  };

  if (checking) return <PageLoader label="Opening your workspace" />;

  if (sent)
    return (
      <AuthPage>
        <div className="account-form">
          <AuthHead title="Check your inbox" intro={<>We sent a link to <strong>{sent}</strong>. It lets you choose a new password.</>} />
          <div className="auth-links">
            <button type="button" className="auth-text-button" onClick={() => go("login")}>
              Back to sign in
            </button>
          </div>
        </div>
      </AuthPage>
    );

  return (
    <AuthPage
      fine={<>Invited by your team? Open the link in the invitation. It puts you straight into the right company.</>}
    >
      <form className="account-form" onSubmit={submit} noValidate>
        <AuthHead
          key={`head-${mode}`}
          title={mode === "login" ? "Welcome back" : "Reset your password"}
          intro={mode === "login" ? "Sign in to your companies and leads." : "We send a link to your email."}
        />
        <motion.div layout={!still} transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }} className="ob-card auth-card">
          <div key={`fields-${mode}`} className="auth-fields">
            {mode === "login" && googleEnabled && (
              <>
                <button type="button" onClick={google} className="c-button full-width auth-google">
                  <GoogleMark />
                  Continue with Google
                </button>
                <div className="bw-or"><b>or</b></div>
              </>
            )}
            <Field label="Work email">
              <input
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                spellCheck={false}
              />
            </Field>
            {mode === "login" && (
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
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </Field>
            )}
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <button className="c-button primary full-width" disabled={busy || resetting}>
              {busy ? "Signing in…" : resetting ? "Sending…" : mode === "login" ? "Sign in" : "Send reset link"}
            </button>
          </div>
        </motion.div>
        <div className="auth-links">
          {mode === "login" ? (
            <>
              <button type="button" className="auth-text-button" onClick={() => go("forgot")}>
                Forgot your password?
              </button>
              <Link to="/request-access" className="auth-text-button">
                Your team uses Sales? Ask them for an account
              </Link>
            </>
          ) : (
            <button type="button" className="auth-text-button" onClick={() => go("login")}>
              Back to sign in
            </button>
          )}
        </div>
        {mode === "login" && (
          <Link to="/onboarding/account" className="auth-door">
            <span className="auth-door-icon" aria-hidden="true">
              <Building2 size={18} />
            </span>
            <span className="auth-door-say">
              <strong>Nobody at your company uses it yet?</strong>
              <small>{`Start a company, free up to ${FREE_LEADS} leads.`}</small>
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        )}
      </form>
    </AuthPage>
  );
}
