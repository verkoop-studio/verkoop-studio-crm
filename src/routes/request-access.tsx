import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/components/rare/toast";
import { motion, useReducedMotion } from "motion/react";
import { supabase, isDatabaseConfigured } from "@/integrations/supabase/client";
import { GoogleMark } from "@/components/AuthSplit";
import { AuthPage, AuthHead } from "@/components/auth/auth-page";
import {
  EMAIL_PATTERN,
  EyeButton,
  PASSWORD_MIN,
  PASSWORD_SHORT,
  PasswordMeter,
} from "@/components/auth/auth-parts";
import { Field } from "@/components/bencho/field";
import { ArrowRight, Building2 } from "@/components/kit/icons";
import { FREE_LEADS } from "@/lib/billing";
import { useLanguage } from "@/hooks/use-language";

export const Route = createFileRoute("/request-access")({
  head: () => ({
    meta: [
      { title: "Ask for an account | Sales" },
      {
        name: "description",
        content:
          "Accounts are given out by your own team. Ask, and an admin at your company approves it.",
      },
      { property: "og:title", content: "Ask for an account | Sales" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: () => (isDatabaseConfigured ? <RequestAccess /> : <Unavailable />),
});

function Unavailable() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-8">
      <div className="panel max-w-lg p-8">
        <h1 className="text-[20px] font-bold tracking-normal text-ink-strong">
          Not taking requests yet
        </h1>
        <p className="mt-3 text-[13px] leading-[1.6] text-body">
          No database is configured for this build, so there is nobody to send a request to.
        </p>
      </div>
    </main>
  );
}

/*
 * Asking for an account is its own page with its own words.
 *
 * Nobody buys a seat here and nobody signs up into an empty workspace: you
 * ask, an admin at your company says yes, and you land in their leads. "I
 * already have an account" goes back to signing in; the self-serve flow,
 * which is a different thing entirely, gets its own door at the foot.
 */
function RequestAccess() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const still = useReducedMotion() ?? false;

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

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!name.trim()) return setError("Enter your name.");
    if (!EMAIL_PATTERN.test(email.trim())) return setError("Enter your work email.");
    if (password.length < PASSWORD_MIN) return setError(PASSWORD_SHORT);
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        // Same reason as the onboarding form: the confirmation mail reads this
        // back to pick its language.
        data: { full_name: name, language },
      },
    });
    if (error) {
      setBusy(false);
      setError(error.message);
      return;
    }
    // Signing in straight away is what files the request against a company.
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (signInError) {
      toast.success("Account created. Confirm it from your email, then sign in.");
      navigate({ to: "/auth" });
      return;
    }
    toast.success("Your request has been sent.");
    navigate({ to: "/pending" });
  };

  const google = async () => {
    setError("");
    const result = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth` },
    });
    if (result.error) setError("Google sign-in failed. Use your email instead.");
  };

  return (
    <AuthPage fine={<>Invited by your team? Open the link in the invitation instead. It puts you straight into the right company.</>}>
      <form className="account-form" onSubmit={submit} noValidate>
        <AuthHead
          title="Ask for an account"
          intro="An admin at your company approves it. We email you when they do."
        />
        <motion.div layout={!still} transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }} className="ob-card auth-card">
          <div className="auth-fields">
            {googleEnabled && (
              <>
                <button type="button" onClick={google} className="c-button full-width auth-google">
                  <GoogleMark />
                  Ask with Google
                </button>
                <div className="bw-or"><b>or</b></div>
              </>
            )}
            <Field label="Your name">
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={200}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <Field label="Work email" hint="We match the domain to your company, so its admin gets the request.">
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
            <Field label="Password" after={<EyeButton shown={shown} onToggle={() => setShown(!shown)} />}>
              <input
                name="password"
                type={shown ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={PASSWORD_MIN}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-describedby="request-password-hint"
              />
            </Field>
            <PasswordMeter value={password} id="request-password-hint" />
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="c-button primary full-width" disabled={busy}>
              {busy ? "Sending…" : "Send request"}
            </button>
          </div>
        </motion.div>
        <div className="auth-links">
          <Link to="/auth" className="auth-text-button">
            I already have an account
          </Link>
        </div>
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
      </form>
    </AuthPage>
  );
}
