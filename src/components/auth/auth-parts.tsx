import { Eye, EyeOff } from "@/components/kit/icons";
import { ROLES } from "@/lib/sales";
import "./auth-parts.css";

/** One password rule for every form that sets one. */
export const PASSWORD_MIN = 12;
export const PASSWORD_STRONG = 15;
export const PASSWORD_HINT = "At least 12 characters; 15 or more is stronger.";
export const PASSWORD_SHORT = "Use at least 12 characters.";

/** 0 empty, 1 too short, 2 long enough, 3 strong. Length only, so it says the same as the hint. */
export function passwordLevel(value: string): 0 | 1 | 2 | 3 {
  if (!value) return 0;
  if (value.length < PASSWORD_MIN) return 1;
  if (value.length < PASSWORD_STRONG) return 2;
  return 3;
}

const LEVEL_WORD = ["", "Too short", "Good", "Strong"] as const;

/** The hint under a new-password field, with a bar that fills as it grows. */
export function PasswordMeter({ value, id }: { value: string; id: string }) {
  const level = passwordLevel(value);
  return (
    <div className="auth-meter" data-level={level}>
      <span className="auth-meter-bar" aria-hidden="true">
        <i />
      </span>
      <p className="password-hint" id={id}>
        <span>{PASSWORD_HINT}</span>
        {level > 0 && <b>{LEVEL_WORD[level]}</b>}
      </p>
    </div>
  );
}

/** The show-password eye that sits inside a Field. */
export function EyeButton({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="c-field-eye"
      data-show={shown}
      aria-label={shown ? "Hide password" : "Show password"}
      aria-pressed={shown}
      onPointerDown={(e) => e.preventDefault()}
      onClick={onToggle}
    >
      <Eye size={16} aria-hidden="true" />
      <EyeOff size={16} aria-hidden="true" />
    </button>
  );
}

export function roleLabel(role: string | null | undefined) {
  return ROLES.find((item) => item.value === role)?.label;
}

/** A role as a small navy chip. */
export function RoleChip({ children }: { children: React.ReactNode }) {
  return <span className="auth-role">{children}</span>;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
