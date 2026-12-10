import { useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Field } from "@/components/bencho/field";
import { Checkbox } from "@/components/bencho/checkbox";
import { SidePanel } from "@/components/kit/side-panel";
import { Check, CheckCircle2, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck } from "@/components/kit/icons";
import { passwordStrength } from "@/components/AuthSplit";
import { toast } from "@/components/rare/toast";
import { supabase } from "@/integrations/supabase/client";

type Step = "verify" | "choose" | "code" | "done";

const MIN = 12;

/**
 * Changing the password is its own short flow, never a field on the settings page:
 * prove it is you with the current password, choose the new one against clear rules,
 * then see what changed. When the project asks for a fresh sign-in before a password
 * change, a one-time code goes to the account's email and the flow asks for it.
 */
export function ChangePassword({ open, onClose, email }: { open: boolean; onClose: () => void; email: string }) {
  const still = useReducedMotion() ?? false;
  const [step, setStep] = useState<Step>("verify");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [code, setCode] = useState("");
  const [others, setOthers] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [signedOutOthers, setSignedOutOthers] = useState(false);

  const close = () => {
    onClose();
    // Nothing typed here outlives the panel.
    window.setTimeout(() => {
      setStep("verify");
      setCurrent("");
      setNext("");
      setAgain("");
      setCode("");
      setOthers(true);
      setError("");
      setSignedOutOthers(false);
    }, 300);
  };

  const strength = passwordStrength(next);
  const rules = [
    { ok: next.length >= MIN, text: `At least ${MIN} characters` },
    { ok: next.length > 0 && next === again, text: "Both entries match" },
    { ok: next.length > 0 && next !== current, text: "Not the same as the current one" },
  ];
  const ready = rules.every((r) => r.ok);

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (!current) return;
    setBusy(true);
    setError("");
    const { error: failed } = await supabase.auth.signInWithPassword({ email, password: current });
    setBusy(false);
    if (failed) {
      setError(/invalid/i.test(failed.message) ? "That is not your current password." : failed.message);
      return;
    }
    setStep("choose");
  };

  const finish = async () => {
    if (others) {
      const { error: failed } = await supabase.auth.signOut({ scope: "others" });
      setSignedOutOthers(!failed);
    }
    setStep("done");
  };

  const save = async (nonce?: string) => {
    setBusy(true);
    setError("");
    const { error: failed } = await supabase.auth.updateUser(nonce ? { password: next, nonce } : { password: next });
    if (failed) {
      setBusy(false);
      const code = (failed as { code?: string }).code ?? "";
      if (code === "reauthentication_needed" || /reauthenticat/i.test(failed.message)) {
        const { error: sendFailed } = await supabase.auth.reauthenticate();
        if (sendFailed) {
          setError(sendFailed.message);
          return;
        }
        setStep("code");
        return;
      }
      if (code === "same_password" || /different from the old/i.test(failed.message)) {
        setError("Pick a password you have not used here before.");
        return;
      }
      if (code === "weak_password") {
        setError("That password is too easy to guess. Make it longer or mix in other characters.");
        return;
      }
      setError(failed.message);
      return;
    }
    await finish();
    setBusy(false);
  };

  const choose = (e: FormEvent) => {
    e.preventDefault();
    if (ready) void save();
  };

  const confirmCode = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim().length >= 6) void save(code.trim());
  };

  const order: Step[] = ["verify", "choose", "done"];
  const at = order.indexOf(step === "code" ? "choose" : step);

  return (
    <SidePanel
      open={open}
      onClose={close}
      title="Change password"
      sub={<span>{email}</span>}
    >
      <ol className="pw-steps" aria-label="Steps">
        {["Verify", "New password", "Done"].map((label, i) => (
          <li key={label} data-state={i < at ? "done" : i === at ? "now" : "next"} aria-current={i === at ? "step" : undefined}>
            <span className="pw-dot">{i < at ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
            <span>{label}</span>
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className="pw-body"
          initial={still ? { opacity: 0 } : { opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={still ? { opacity: 0 } : { opacity: 0, x: -14 }}
          transition={{ duration: 0.22 }}
        >
          {step === "verify" && (
            <form onSubmit={verify} noValidate>
              {/* lets a password manager file this under the right account */}
              <input type="email" autoComplete="username" value={email} readOnly hidden />
              <Lead icon={<LockKeyhole size={18} />} title="Confirm it's you">
                Enter the password you use now. This keeps anyone at an unlocked screen from changing it.
              </Lead>
              <Secret label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" autoFocus />
              {error && <p className="pw-error" role="alert">{error}</p>}
              <div className="pw-foot">
                <button type="button" className="c-button" onClick={close}>
                  Cancel
                </button>
                <button type="submit" className="c-button primary" disabled={!current || busy}>
                  {busy ? "Checking…" : "Continue"}
                </button>
              </div>
            </form>
          )}

          {step === "choose" && (
            <form onSubmit={choose} noValidate>
              {/* lets a password manager file this under the right account */}
              <input type="email" autoComplete="username" value={email} readOnly hidden />
              <Lead icon={<KeyRound size={18} />} title="Choose a new password">
                Use something you do not use anywhere else. A password manager can make one for you.
              </Lead>
              <Secret label="New password" value={next} onChange={setNext} autoComplete="new-password" autoFocus />
              <div className="ob-strength pw-strength" aria-live="polite">
                <span className="ob-strength-bar">
                  <motion.b animate={{ width: strength.width }} style={{ background: strength.ink }} transition={{ duration: 0.3 }} />
                </span>
                <span style={{ color: next ? strength.ink : undefined }}>{strength.label || "Strength"}</span>
              </div>
              <Secret label="Type it again" value={again} onChange={setAgain} autoComplete="new-password" />
              <ul className="pw-rules">
                {rules.map((r) => (
                  <li key={r.text} data-ok={r.ok || undefined}>
                    <span className="pw-tick" aria-hidden="true">
                      <Check size={10} />
                    </span>
                    <span>{r.text}</span>
                    <span className="sr-only">{r.ok ? "done" : "not yet"}</span>
                  </li>
                ))}
              </ul>
              <Checkbox checked={others} onChange={setOthers} hint="Anyone signed in elsewhere has to sign in again with the new password.">
                Sign out on my other devices
              </Checkbox>
              {error && <p className="pw-error" role="alert">{error}</p>}
              <div className="pw-foot">
                <button type="button" className="c-button" onClick={() => (setStep("verify"), setError(""))}>
                  Back
                </button>
                <button type="submit" className="c-button primary" disabled={!ready || busy}>
                  {busy ? "Saving…" : "Change password"}
                </button>
              </div>
            </form>
          )}

          {step === "code" && (
            <form onSubmit={confirmCode} noValidate>
              <Lead icon={<Mail size={18} />} title="Check your email">
                Enter the one-time code we just emailed you. It saves the new password.
              </Lead>
              <Field label="Code from the email">
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\s/g, ""))}
                  autoFocus
                />
              </Field>
              {error && <p className="pw-error" role="alert">{error}</p>}
              <div className="pw-foot">
                <button type="button" className="c-button" disabled={busy} onClick={() => void supabase.auth.reauthenticate().then(() => toast.success("New code sent"))}>
                  Send a new code
                </button>
                <button type="submit" className="c-button primary" disabled={code.trim().length < 6 || busy}>
                  {busy ? "Saving…" : "Save password"}
                </button>
              </div>
            </form>
          )}

          {step === "done" && (
            <div className="pw-done">
              <motion.span
                className="pw-done-mark"
                initial={still ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", bounce: 0.45, duration: 0.6 }}
              >
                <ShieldCheck size={26} aria-hidden="true" />
              </motion.span>
              <h3>Password changed</h3>
              <ul className="pw-summary">
                <li>
                  <CheckCircle2 size={14} aria-hidden="true" /> Use the new password next time you sign in.
                </li>
                <li>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  {signedOutOthers ? "Your other devices are signed out." : "Your other devices stay signed in."}
                </li>
              </ul>
              <div className="pw-foot">
                <button type="button" className="c-button primary" onClick={close} autoFocus>
                  Done
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </SidePanel>
  );
}

function Lead({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="pw-lead">
      <span className="pw-lead-icon" aria-hidden="true">
        {icon}
      </span>
      <span>
        <strong>{title}</strong>
        <small>{children}</small>
      </span>
    </div>
  );
}

function Secret({
  label,
  value,
  onChange,
  autoComplete,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  autoFocus?: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <Field
      label={label}
      after={
        <button
          type="button"
          className="c-field-eye"
          data-show={shown}
          aria-label={shown ? "Hide password" : "Show password"}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => setShown(!shown)}
        >
          <Eye size={16} aria-hidden="true" />
          <EyeOff size={16} aria-hidden="true" />
        </button>
      }
    >
      <input
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus={autoFocus}
        spellCheck={false}
      />
    </Field>
  );
}
