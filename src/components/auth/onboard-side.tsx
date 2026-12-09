import { motion, useReducedMotion } from "motion/react";
import { Brand } from "@/components/kit/brand";

/**
 * The right half of the sign-in and set-up pages: a large headline with one phrase on a navy
 * highlight, a line under it, and the navy stage with a white card floating on it, two callouts
 * pinned to the card's edges and the tools the CRM works with in the corner. Each page brings its own card.
 */
export function OnboardSide({
  lead,
  hl,
  text,
  label,
  marks = ["Every lead followed", "Nothing forgotten"],
  children,
}: {
  lead: string;
  hl: string;
  text: string;
  label: string;
  marks?: [string, string];
  children: React.ReactNode;
}) {
  const still = useReducedMotion() ?? false;
  const enter = (i: number) =>
    still
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as [number, number, number, number], delay: 0.08 + i * 0.07 },
        };
  return (
    <aside className="ob-side" aria-label={label}>
      <div className="ob-side-say">
        <motion.h2 key={hl} className="ob-side-title" {...enter(0)}>
          {lead} <span className="ob-hl">{hl}</span>
        </motion.h2>
        <motion.p key={text} className="ob-side-text" {...enter(1)}>
          {text}
        </motion.p>
      </div>
      <motion.div
        className="ob-stage"
        initial={still ? false : { opacity: 0, x: 28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
      >
        <span className="ob-stage-glow" aria-hidden="true" />
        <div className="ob-stage-card">
          {children}
          <span className="ob-mark ob-mark-a" aria-hidden="true">
            <i className="ob-mark-dot" />
            <i className="ob-mark-line" />
            <span className="ob-mark-label">{marks[0]}</span>
          </span>
          <span className="ob-mark ob-mark-b" aria-hidden="true">
            <i className="ob-mark-dot" />
            <i className="ob-mark-line" />
            <span className="ob-mark-label">{marks[1]}</span>
          </span>
        </div>
        <div className="ob-stage-corner">
          <span>Leads from</span>
          {["Website", "Google", "LinkedIn", "Email"].map((c) => (
            <span key={c} className="ob-stage-tool" title={c}>
              <Brand channel={c === "Website" ? "Organic" : c} />
            </span>
          ))}
        </div>
      </motion.div>
    </aside>
  );
}
