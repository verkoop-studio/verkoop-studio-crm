import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useLanguage, type Language } from "@/hooks/use-language";

const OPTIONS: [Language, string, string][] = [
  ["en", "EN", "English"],
  ["fr", "FR", "Français"],
  ["nl", "NL", "Nederlands"],
];

/** EN · FR · NL as one small switch with a sliding thumb. Each label stays in its own language. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const { language, setLanguage } = useLanguage();
  const reduced = useReducedMotion() ?? false;
  // The saved language is read after the first paint: place the thumb there without a slide.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(true), 500);
    return () => window.clearTimeout(t);
  }, []);
  const still = reduced || !settled;
  return (
    <div className={`lang-switch ${className}`} role="radiogroup" aria-label="Language" translate="no">
      {OPTIONS.map(([key, short, name]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={language === key}
          title={name}
          onClick={() => setLanguage(key)}
        >
          {language === key && (
            <motion.span
              layoutId="lang-thumb"
              className="lang-thumb"
              transition={still ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40, mass: 0.6 }}
            />
          )}
          <span>{short}</span>
        </button>
      ))}
    </div>
  );
}
