import { Check } from "@/components/kit/icons";
import { Brand } from "@/components/kit/brand";

/** One sample lead on the sign-in stage: where it came from, each touch, and how far it got. */
export function LeadJourneyCard() {
  const steps: [string, string, string, string][] = [
    ["Came in", "Organic", "Website form", "Quote for a kitchen"],
    ["First call", "Email", "Sofie", "Visit booked"],
    ["Proposal", "LinkedIn", "Sofie", "€24.500 sent"],
  ];
  return (
    <div className="ob-preview">
      <div className="ob-biz auth-journey" data-ready>
        <div className="ob-biz-head">
          <span className="ob-biz-logo" aria-hidden="true">
            HK
          </span>
          <span className="ob-biz-name">
            <strong>Hanssens Keukens</strong>
            <small>Three touches, twelve days</small>
          </span>
          <span className="ob-biz-ready">
            <Check size={12} />
            Won
          </span>
        </div>
        <dl className="ob-biz-rows">
          {steps.map(([step, mark, who, detail]) => (
            <div key={step}>
              <dt>{step}</dt>
              <dd>
                <span className="ob-biz-tool">
                  <Brand channel={mark} small />
                  {who}
                </span>
                <span className="ob-biz-soft"> · {detail}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="ob-biz-foot">
          <span>Pipeline</span>
          <span className="ob-biz-bar">
            <b style={{ width: "100%" }} />
          </span>
          <span>5 of 5</span>
        </div>
      </div>
    </div>
  );
}
