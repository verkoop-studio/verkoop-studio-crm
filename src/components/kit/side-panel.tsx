import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "./icons";

const SPRING = { type: "spring" as const, bounce: 0.18, duration: 0.5 };

/**
 * A panel that slides in from the right edge over a soft scrim. On a phone it is a centred card that
 * rises into place. Escape, the close button or a click on the scrim closes it. Focus moves into it on
 * open and back to where it was on close.
 */
export function SidePanel({
  open,
  onClose,
  title,
  sub,
  children,
  foot,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  sub?: React.ReactNode;
  children: React.ReactNode;
  foot?: React.ReactNode;
  wide?: boolean;
}) {
  const still = useReducedMotion() ?? false;
  const panel = useRef<HTMLElement>(null);
  const back = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement as HTMLElement | null;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", key);
    requestAnimationFrame(() => {
      const first = panel.current?.querySelector<HTMLElement>("input,select,textarea,button:not(.c-icon-button)");
      (first ?? panel.current)?.focus({ preventScroll: true });
    });
    return () => {
      document.removeEventListener("keydown", key);
      back.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  const phone = window.matchMedia("(max-width:900px)").matches;
  const enter = still ? { opacity: 0 } : phone ? { y: 18, opacity: 0, scale: 0.97 } : { x: 40, opacity: 0, scale: 0.98 };
  const leave = still ? { opacity: 0 } : phone ? { y: 12, opacity: 0, scale: 0.98 } : { x: 30, opacity: 0 };

  // The portal leaves the app frame, so it carries the frame's class with it: every .c-shell rule for
  // buttons, tabs, chips and cards reaches the panel. display:contents keeps it out of the layout.
  return createPortal(
    <div className="c-shell c-shell-portal">
    <AnimatePresence>
      {open && (
        <motion.div
          className="cal-scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: still ? 0 : 0.2 }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.aside
            ref={panel}
            tabIndex={-1}
            className="cal-panel"
            style={wide ? { width: "min(560px,100%)" } : {}}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={enter}
            animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            exit={leave}
            transition={still ? { duration: 0 } : SPRING}
          >
            <header className="cal-panel-head">
              <div>
                <h2>{title}</h2>
                {sub ? <span>{sub}</span> : null}
              </div>
              <button type="button" className="c-icon-button" aria-label="Close" onClick={onClose}>
                <X size={15} />
              </button>
            </header>
            <div className="cal-panel-body">{children}</div>
            {foot ? <footer className="cal-panel-foot">{foot}</footer> : null}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
    </div>,
    document.body,
  );
}
