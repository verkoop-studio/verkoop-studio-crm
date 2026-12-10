import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Globe, Upload, UserPlus, Users } from "@/components/kit/icons";
import { CompanyPreview, OnboardShell } from "@/components/onboarding/ob-shell";
import { clearDraft, createWorkspace, readDraft, writeDraft, type FillWith } from "@/lib/onboarding";

export const Route = createFileRoute("/onboarding/video")({
  head: () => ({ meta: [{ title: "Opening your workspace | Sales" }] }),
  component: Opening,
});

type State = { kind: "busy"; phase: number } | { kind: "ready" } | { kind: "failed"; message: string; signedOut: boolean };

const PHASES = ["Saving your company", "Setting up the stages", "Preparing your list"];

const FIRST: Record<FillWith, { title: string; hint: string; to: "/leads" | "/import" | "/settings"; Icon: typeof Globe }> = {
  form: { title: "Put the form on your website", hint: "Copy one snippet. Each request lands in New.", to: "/settings", Icon: Globe },
  csv: { title: "Import your list", hint: "A CSV or Excel file. Map the columns once.", to: "/import", Icon: Upload },
  hand: { title: "Add your first lead", hint: "A company, a person and a next step.", to: "/leads", Icon: UserPlus },
};

/* Step 3. The workspace opens here, with each step ticked off, then the ready screen says where to start. */
function Opening() {
  const navigate = useNavigate();
  const still = useReducedMotion() ?? false;
  const draft = useRef(readDraft()).current;
  const name = (draft.companyName ?? "").trim() || "My company";
  const fill = draft.fillWith ?? "hand";
  const [state, setState] = useState<State>({ kind: "busy", phase: 0 });
  const started = useRef(false);

  const open = useCallback(async () => {
    setState({ kind: "busy", phase: 0 });
    // Made once: a reload of this step, or Back from the app, finds the company already there.
    if (readDraft().createdId) {
      setState({ kind: "ready" });
      return;
    }
    // No set-up in progress (Back from the app after the draft was cleared): nothing to make here.
    if (!draft.companyName?.trim()) {
      navigate({ to: "/dashboard" });
      return;
    }
    const call = createWorkspace(name);
    // The call is one request. The phases pace the card so each line is readable, never longer than the call.
    const tick = (phase: number) => setState((s) => (s.kind === "busy" ? { kind: "busy", phase } : s));
    const t1 = window.setTimeout(() => tick(1), still ? 0 : 650);
    const result = await call;
    window.clearTimeout(t1);
    if (!result.ok) {
      setState({ kind: "failed", message: result.message, signedOut: result.reason === "signed-out" });
      return;
    }
    writeDraft({ createdId: result.id });
    tick(2);
    window.setTimeout(() => setState({ kind: "ready" }), still ? 0 : 700);
  }, [draft.companyName, name, navigate, still]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void open();
  }, [open]);

  const go = (to: "/leads" | "/import" | "/settings") => {
    clearDraft();
    navigate({ to });
  };

  const first = FIRST[fill];
  const steps: [string, string, React.ReactNode, "/leads" | "/import" | "/settings"][] = [
    [first.title, first.hint, <first.Icon key="i" size={16} />, first.to],
    ["Invite your team", "One price for the company, however many people.", <Users key="i" size={16} />, "/settings"],
    ["Give each lead a next step", "A date and an owner, so nothing goes quiet.", <Check key="i" size={16} />, "/leads"],
  ];
  const rise = (i: number) =>
    still
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { delay: 0.3 + i * 0.07, duration: 0.45, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
        };

  return (
    <OnboardShell
      step={3}
      title={state.kind === "ready" ? "You're in" : "Opening your workspace"}
      intro={state.kind === "ready" ? "Three things get the most out of the first week." : "This takes a few seconds."}
      preview={<CompanyPreview step={state.kind === "ready" ? 3 : 2} name={name} person={draft.fullName} fill={fill} />}
    >
      {state.kind === "busy" && (
        <div className="bw-creating-card ob-opening" role="status" aria-live="polite">
          <svg className="bw-spin" viewBox="0 0 48 48" aria-hidden="true">
            <defs>
              <linearGradient id="ob-spin-g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--vsp-accent)" />
                <stop offset="1" stopColor="#4ade80" />
              </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="19" className="bw-spin-track" />
            <circle cx="24" cy="24" r="19" className="bw-spin-arc" stroke="url(#ob-spin-g)" />
          </svg>
          <div className="bw-creating-say">
            <strong>{`Creating ${name}`}</strong>
            <ol>
              {PHASES.map((label, id) => {
                const s = state.phase > id ? "done" : state.phase === id ? "now" : "next";
                return (
                  <li key={label} data-state={s}>
                    <i>{s === "done" && <Check size={10} />}</i>
                    {label}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}

      {state.kind === "failed" && (
        <div className="ob-opening-failed">
          <p className="auth-error" role="alert">
            <strong>{state.signedOut ? "You were signed out." : "The workspace did not open."}</strong>{" "}
            {state.signedOut ? "Sign in again and your set-up carries on." : state.message}
          </p>
          <div className="bw-foot">
            <Link to="/onboarding/company" className="c-button quiet">
              Back
            </Link>
            <span className="bw-foot-end">
              {state.signedOut ? (
                <Link to="/auth" className="c-button primary">
                  Sign in
                </Link>
              ) : (
                <button type="button" className="c-button primary" onClick={() => void open()}>
                  Try again
                </button>
              )}
            </span>
          </div>
        </div>
      )}

      {state.kind === "ready" && (
        <div className="bw-ready">
          <motion.div
            className="bw-ready-hero"
            initial={still ? false : { opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={still ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 24, delay: 0.05 }}
          >
            <span className="bw-ready-logo" aria-hidden="true">
              {name.slice(0, 1).toUpperCase()}
              <motion.i
                className="bw-ready-tick"
                initial={still ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={still ? { duration: 0 } : { type: "spring", bounce: 0.5, duration: 0.6, delay: 0.35 }}
              >
                <Check size={12} />
              </motion.i>
            </span>
            <div className="bw-ready-say">
              <span className="bw-ready-eyebrow">Workspace created</span>
              <h3>{`${name} is ready`}</h3>
              <p>You are its admin. Everything here can change in Settings.</p>
            </div>
          </motion.div>
          <span className="bw-label">Start here</span>
          <ol className="bw-next">
            {steps.map(([title, hint, icon, to], i) => (
              <motion.li key={title} data-first={i === 0 || undefined} {...rise(i)}>
                <button type="button" className="ob-next-row" onClick={() => go(to)}>
                  <b className="bw-next-n">{i + 1}</b>
                  <span className="bw-next-say">
                    <strong>
                      {title}
                      {i === 0 && <em>First</em>}
                    </strong>
                    <small>{hint}</small>
                  </span>
                  <span className="bw-next-tools" aria-hidden="true">
                    <span className="bw-next-icon">{icon}</span>
                  </span>
                </button>
              </motion.li>
            ))}
          </ol>
          <div className="bw-foot">
            <span className="bw-foot-end">
              <button type="button" className="c-button primary ob-next" onClick={() => go("/leads")}>
                Go to my leads
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </span>
          </div>
        </div>
      )}
    </OnboardShell>
  );
}
