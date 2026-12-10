import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { SidePanel } from "@/components/kit/side-panel";
import { SlideConfirm } from "@/components/bencho/slide-confirm";
import { CircleAlert } from "@/components/kit/icons";

/**
 * The step before a change that cannot be quietly undone: what it is, what happens next, one slide
 * to do it. Rotating a secret, changing someone's role and the like go through here, never a bare button.
 */
export function ConfirmPanel({
  open,
  onClose,
  title,
  icon,
  lead,
  effects,
  slide,
  onConfirm,
  danger = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  icon: ReactNode;
  lead: ReactNode;
  effects: ReactNode[];
  slide: string;
  onConfirm: () => void;
  danger?: boolean;
}) {
  const still = useReducedMotion() ?? false;
  return (
    <SidePanel open={open} onClose={onClose} title={title}>
      <div className="cf-body">
        <div className="pw-lead">
          <span className={`pw-lead-icon${danger ? " danger" : ""}`} aria-hidden="true">
            {icon}
          </span>
          <span className="cf-lead">{lead}</span>
        </div>
        <ul className="cf-effects">
          {effects.map((effect, i) => (
            <motion.li
              key={i}
              initial={still ? false : { opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: still ? 0 : 0.08 + i * 0.06, duration: 0.25 }}
            >
              <CircleAlert size={14} aria-hidden="true" />
              <span>{effect}</span>
            </motion.li>
          ))}
        </ul>
        <div className="cf-foot">
          <button type="button" className="c-button" onClick={onClose}>
            Cancel
          </button>
          <SlideConfirm
            label={slide}
            doneLabel="Done"
            {...(danger ? { tone: "danger" as const } : {})}
            onConfirm={() => {
              onConfirm();
              window.setTimeout(onClose, still ? 0 : 450);
            }}
          />
        </div>
      </div>
    </SidePanel>
  );
}
