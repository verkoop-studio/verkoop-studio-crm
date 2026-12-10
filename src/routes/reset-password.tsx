import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "@/components/rare/toast";
import { motion, useReducedMotion } from "motion/react";
import { supabase } from "@/integrations/supabase/client";
import { AuthPage, AuthHead } from "@/components/auth/auth-page";
import { PageLoader } from "@/components/auth/page-loader";
import {
  EMAIL_PATTERN,
  EyeButton,
  PASSWORD_MIN,
  PASSWORD_SHORT,
  PasswordMeter,
} from "@/components/auth/auth-parts";
import { Field } from "@/components/bencho/field";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({ meta: [{ title: "Choose a new password | Sales" }] }),
  component: ResetPassword,
});

/**
 * Where the "Forgot it?" email lands. Supabase puts a recovery session in
 * place when the link opens, which is the only thing that lets this page set
 * a new password; without one it says so and offers a fresh link instead.
 */
function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "yes" | "no">("checking");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const still = useReducedMotion() ?? false;

  useEffect(() => {
    // Only a reset link opens the form. A tab that is simply signed in goes through Settings, where the
    // current password is asked first. An expired or used link lands on the "send a new one" screen.
    const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
    const expired = Boolean(params.get("error_code") || params.get("error"));
    const fromLink = params.get("type") === "recovery" || new URLSearchParams(window.location.search).has("code");
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) setReady("yes");
    });
    void supabase.auth.getSession().then(({ data }) => {
      setReady((current) => (current === "yes" ? "yes" : !expired && fromLink && data.session ? "yes" : "no"));
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < PASSWORD_MIN) return setError(PASSWORD_SHORT);
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    toast.success("New password saved.");
    navigate({ to: "/dashboard" });
  };

  const resend = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const address = email.trim();
    if (!EMAIL_PATTERN.test(address)) return setError("Enter your work email.");
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(address);
  };

  if (ready === "checking") return <PageLoader label="Checking your link" />;

  const backToSignIn = (
    <div className="auth-links">
      <Link to="/auth" className="auth-text-button">
        Back to sign in
      </Link>
    </div>
  );

  if (sent)
    return (
      <AuthPage>
        <div className="account-form">
          <AuthHead title="Check your inbox" intro={<>We sent a new link to <strong>{sent}</strong>.</>} />
          {backToSignIn}
        </div>
      </AuthPage>
    );

  const expired = ready === "no";

  return (
    <AuthPage>
      <form className="account-form" onSubmit={expired ? resend : save} noValidate>
        <AuthHead
          title={expired ? "This link has expired" : "Choose a new password"}
          intro={
            expired
              ? "It was already used or is too old. We can send you a new one."
              : "Use one you don't use anywhere else. You stay signed in."
          }
        />
        <motion.div layout={!still} transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }} className="ob-card auth-card">
          <div className="auth-fields">
            {expired ? (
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
            ) : (
              <>
                <Field label="New password" after={<EyeButton shown={shown} onToggle={() => setShown(!shown)} />}>
                  <input
                    name="password"
                    type={shown ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={PASSWORD_MIN}
                    maxLength={128}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-describedby="reset-password-hint"
                  />
                </Field>
                <PasswordMeter value={password} id="reset-password-hint" />
              </>
            )}
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="c-button primary full-width" disabled={busy}>
              {expired ? (busy ? "Sending…" : "Send a new link") : busy ? "Saving…" : "Save password"}
            </button>
          </div>
        </motion.div>
        {backToSignIn}
      </form>
    </AuthPage>
  );
}
