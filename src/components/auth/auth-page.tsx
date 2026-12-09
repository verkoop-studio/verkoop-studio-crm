import { Mark, PRODUCT_SHORT } from "@/components/brand";
import { LanguageSwitch } from "@/components/kit/language-switch";
import { OnboardSide } from "./onboard-side";
import { LeadJourneyCard } from "./lead-journey-card";

/**
 * The sign-in family's page: the brand, the form in the middle of the left half, a fine line at the
 * foot, and the navy stage on the right (hidden below 1024px, so on a phone the form comes first).
 */
export function AuthPage({
  children,
  fine,
  side,
}: {
  children: React.ReactNode;
  fine?: React.ReactNode;
  side?: React.ReactNode;
}) {
  return (
    <main className="ob ob-auth c-shell-auth">
      <section className="ob-main">
        <header className="ob-brand">
          <Mark size={26} />
          <strong>{PRODUCT_SHORT}</strong>
          <LanguageSwitch />
        </header>
        <div className="ob-flow auth-flow">{children}</div>
        {fine ? <p className="ob-fine">{fine}</p> : null}
      </section>
      {side ?? (
        <OnboardSide
          lead="Every lead, followed to"
          hl="the sale."
          text="Leads from your website, calls and campaigns in one list, each with its next step, until it is won."
          label="What Sales shows"
        >
          <LeadJourneyCard />
        </OnboardSide>
      )}
    </main>
  );
}

/** The head of a sign-in step: the title and one line. */
export function AuthHead({ title, intro }: { title: string; intro?: React.ReactNode }) {
  return (
    <div className="auth-head">
      <h1 className="ob-title">{title}</h1>
      {intro ? <p className="auth-intro">{intro}</p> : null}
    </div>
  );
}
