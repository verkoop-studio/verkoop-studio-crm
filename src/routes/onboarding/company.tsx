import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Field } from "@/components/bencho/field";
import { ArrowRight } from "@/components/kit/icons";
import { HandArt, LeadsArt, ListArt } from "@/components/onboarding/art";
import { CompanyPreview, OnboardShell } from "@/components/onboarding/ob-shell";
import { readDraft, writeDraft, type FillWith } from "@/lib/onboarding";

export const Route = createFileRoute("/onboarding/company")({
  head: () => ({ meta: [{ title: "Your company | Sales" }] }),
  component: Company,
});

const OPTIONS: { key: FillWith; name: string; what: string; Art: typeof LeadsArt }[] = [
  { key: "form", name: "A form on my website", what: "Every request lands in New, with the page it came from.", Art: LeadsArt },
  { key: "csv", name: "I have a list", what: "Import a CSV from a trade show, LinkedIn or a spreadsheet.", Art: ListArt },
  { key: "hand", name: "I add them myself", what: "Start empty and type in the first one.", Art: HandArt },
];

/* Step 2. One workspace holds one company. */
function Company() {
  const navigate = useNavigate();
  const draft = readDraft();
  const still = useReducedMotion() ?? false;
  const [name, setName] = useState(draft.companyName ?? "");
  const [pick, setPick] = useState<FillWith>(draft.fillWith ?? "form");
  const [error, setError] = useState("");

  const next = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Enter your company's name.");
      return;
    }
    writeDraft({ companyName: name.trim(), fillWith: pick });
    navigate({ to: "/onboarding/video" });
  };

  return (
    <OnboardShell
      step={2}
      title="Your company"
      intro="A workspace holds one company. Its leads never mix with another's."
      preview={<CompanyPreview step={2} name={name} person={draft.fullName} fill={pick} />}
    >
      <form className="bw-pane-form" onSubmit={next} noValidate>
        <Field label="Company name" hint="On quotes, invitations and the website form.">
          <input
            name="company"
            autoComplete="organization"
            required
            maxLength={200}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError("");
            }}
          />
        </Field>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <div className="bw-group">
          <span className="bw-label">Where do your first leads come from?</span>
          <div className="bw-big-list" role="radiogroup" aria-label="Where do your first leads come from?">
            {OPTIONS.map(({ key, name: title, what, Art }, i) => (
              <motion.button
                key={key}
                type="button"
                role="radio"
                aria-checked={pick === key}
                data-on={pick === key || undefined}
                className="bw-big"
                onClick={() => setPick(key)}
                initial={still ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: 0.06 * i }}
              >
                <span className="bw-big-radio" aria-hidden="true" />
                <span className="bw-big-say">
                  <strong>{title}</strong>
                  <span>{what}</span>
                </span>
                <span className="bw-big-icon" aria-hidden="true" style={{ marginLeft: "auto" }}>
                  <Art />
                </span>
              </motion.button>
            ))}
          </div>
          <p className="bw-fine">The others are a click away once you are in.</p>
        </div>
        <div className="bw-foot">
          <Link to="/onboarding/account" className="c-button quiet">
            Back
          </Link>
          <span className="bw-foot-end">
            <button type="submit" className="c-button primary ob-next">
              Open my workspace
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </span>
        </div>
      </form>
    </OnboardShell>
  );
}
