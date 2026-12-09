import { Link } from "@tanstack/react-router";
import { LanguageSwitch } from "@/components/kit/language-switch";
import { motion, useReducedMotion } from "motion/react";
import { Mark, PRODUCT_SHORT } from "@/components/brand";
import { Check } from "@/components/kit/icons";
import { Brand } from "@/components/kit/brand";
import { OnboardSide } from "@/components/auth/onboard-side";
import { FREE_LEADS } from "@/lib/billing";
import type { FillWith } from "@/lib/onboarding";

export const OB_STEPS = ["Account", "Company", "Ready"] as const;

/**
 * The step track from the dashboard's setup: numbered dots on one line that fills up to the
 * current step, with a halo on the one you are on.
 */
export function StepTrack({ step }: { step: number }) {
  const still = useReducedMotion() ?? false;
  const n = OB_STEPS.length;
  return (
    <nav className="bw-track" aria-label="Set-up steps" style={{ "--n": n } as React.CSSProperties}>
      <span className="bw-track-line" aria-hidden="true">
        <motion.b
          initial={still ? false : { scaleX: Math.max(0, (step - 2) / (n - 1)) }}
          animate={{ scaleX: (step - 1) / (n - 1) }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </span>
      <ol>
        {OB_STEPS.map((label, i) => {
          const number = i + 1;
          const done = number < step;
          const on = number === step;
          return (
            <li key={label}>
              <span className={`bw-step${done ? " done" : ""}${on ? " on" : ""}`} aria-current={on ? "step" : undefined}>
                <span className="bw-dot">
                  {on && <motion.span layoutId="ob-halo" className="bw-halo" />}
                  {done ? <Check size={13} /> : number}
                </span>
                <span className="bw-step-text">{label}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const SOURCE: Record<FillWith, [string, string]> = {
  form: ["Organic", "Website form"],
  csv: ["Email", "A list you import"],
  hand: ["Email", "Added by hand"],
};

/** The company as it is being described, on the navy stage: it fills in step by step. */
export function CompanyPreview({
  step,
  name,
  person,
  fill,
}: {
  step: number;
  name?: string | undefined;
  person?: string | undefined;
  fill?: FillWith | undefined;
}) {
  const ready = step >= 3;
  const initial = (name?.trim() || "?").slice(0, 1).toUpperCase();
  return (
    <div className="ob-preview">
      <div className="ob-biz" data-ready={ready || undefined}>
        <div className="ob-biz-head">
          <span className="ob-biz-logo" aria-hidden="true">
            {initial}
          </span>
          <span className="ob-biz-name">
            <strong>{name?.trim() || "Your company"}</strong>
            <small>{person ? `${person}, admin` : "One workspace, one company"}</small>
          </span>
          {ready && (
            <span className="ob-biz-ready">
              <Check size={12} />
              Ready
            </span>
          )}
        </div>
        <dl className="ob-biz-rows">
          <div>
            <dt>Leads from</dt>
            <dd>
              {fill ? (
                <span className="ob-biz-tool">
                  <Brand channel={SOURCE[fill][0]} small />
                  {SOURCE[fill][1]}
                </span>
              ) : (
                <span className="ob-biz-soft">Pick in the next step</span>
              )}
            </dd>
          </div>
          <div>
            <dt>Stages</dt>
            <dd>New · Contacted · Engaged · Meeting · Closing</dd>
          </div>
          <div>
            <dt>Plan</dt>
            <dd>
              Free <span className="ob-biz-soft">{`up to ${FREE_LEADS} leads`}</span>
            </dd>
          </div>
        </dl>
        <div className="ob-biz-foot">
          <span>Set-up</span>
          <span className="ob-biz-bar">
            <b style={{ width: `${Math.round((Math.min(step, 3) / 3) * 100)}%` }} />
          </span>
          <span>{`${Math.min(step, 3)} of 3`}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * A set-up page: the brand and the step track over a framed card on the left, the company
 * filling in on the navy stage on the right.
 */
export function OnboardShell({
  step,
  title,
  intro,
  children,
  preview,
  fine,
}: {
  step: number;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  preview: React.ReactNode;
  fine?: React.ReactNode;
}) {
  return (
    <main className="ob ob-auth">
      <section className="ob-main">
        <header className="ob-brand">
          <Link to="/auth" className="ob-brand" aria-label="Sales, sign in">
            <Mark size={26} />
            <strong>{PRODUCT_SHORT}</strong>
          </Link>
          <LanguageSwitch />
        </header>
        <div className="ob-flow">
          <div className="auth-head" key={`head-${step}`}>
            <h1 className="ob-title">{title}</h1>
            {intro ? <p className="auth-intro">{intro}</p> : null}
          </div>
          <div className="ob-card auth-card">
            <StepTrack step={step} />
            <div className="bw-pane" key={`pane-${step}`}>
              {children}
            </div>
          </div>
        </div>
        {fine ? <p className="ob-fine">{fine}</p> : null}
      </section>
      <OnboardSide
        lead="Your leads,"
        hl="in one place."
        text="One list for every lead, a board for every stage, and a next step on each, so nothing goes quiet."
        label="Your company"
        marks={["One list", "A next step"]}
      >
        {preview}
      </OnboardSide>
    </main>
  );
}
