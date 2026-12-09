import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { supabase } from "@/integrations/supabase/client";
import { AuthPage, AuthHead } from "@/components/auth/auth-page";
import { PageLoader } from "@/components/auth/page-loader";
import "@/components/auth/auth-parts.css";
import { Check, RefreshCw } from "@/components/kit/icons";

export const Route = createFileRoute("/pending")({
  head: () => ({
    meta: [
      { title: "Account pending approval | Sales CRM" },
      { name: "description", content: "Your account request is pending administrator approval." },
      { property: "og:title", content: "Account pending approval | Sales CRM" },
      {
        property: "og:description",
        content: "Your account request is pending administrator approval.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PendingPage,
});

const POLL_MS = 30_000;

const STEPS = [
  { title: "Sent", note: "Your request is in." },
  { title: "An admin reviews it", note: "Someone at your company approves it." },
  { title: "You get in", note: "This page opens your workspace by itself." },
] as const;

/** The step you are on: the first is done the moment the request exists. */
const CURRENT = 1;

function PendingPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"pending" | "declined" | "checking">("checking");
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const still = useReducedMotion() ?? false;

  const check = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!alive.current) return;
    if (!auth.user) {
      navigate({ to: "/auth", replace: true });
      return;
    }
    const { data: roles } = await supabase.rpc("list_my_companies");
    if (!alive.current) return;
    if (roles && roles.length > 0) {
      navigate({ to: "/dashboard", replace: true });
      return;
    }
    const { data: request } = await supabase
      .from("account_requests")
      .select("status")
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (!alive.current) return;
    setStatus(request?.status === "declined" ? "declined" : "pending");
  }, [navigate]);

  // Look once now, then every 30 seconds, so an approval moves you on without a reload.
  useEffect(() => {
    alive.current = true;
    void check();
    const timer = window.setInterval(() => void check(), POLL_MS);
    return () => {
      alive.current = false;
      window.clearInterval(timer);
    };
  }, [check]);

  const checkNow = async () => {
    setBusy(true);
    await check();
    if (alive.current) setBusy(false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  if (status === "checking") return <PageLoader label="Checking your request" />;

  const declined = status === "declined";

  return (
    <AuthPage>
      <div className="account-form">
        <AuthHead
          title={declined ? "Request declined" : "Waiting for approval"}
          intro={
            declined
              ? "An admin at your company did not approve this account. Ask them directly."
              : "Your request is with an admin at your company."
          }
        />
        <motion.div layout={!still} transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }} className="ob-card auth-card">
          <div className="auth-fields">
            {!declined && (
              <>
                <ol className="bw-next auth-steps" aria-label="Your request">
                  {STEPS.map((step, i) => (
                    <li
                      key={step.title}
                      data-done={i < CURRENT || undefined}
                      data-first={i === CURRENT || undefined}
                      aria-current={i === CURRENT ? "step" : undefined}
                    >
                      <span className="bw-next-n" aria-hidden="true">
                        {i < CURRENT ? <Check size={14} /> : i + 1}
                      </span>
                      <span className="bw-next-say">
                        <strong>{step.title}</strong>
                        <small>{step.note}</small>
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="auth-note">We check every 30 seconds.</p>
              </>
            )}
            <button type="button" className="c-button full-width" disabled={busy} onClick={checkNow}>
              <RefreshCw size={15} aria-hidden="true" />
              {busy ? "Checking…" : "Check now"}
            </button>
          </div>
        </motion.div>
        <div className="auth-links">
          <button type="button" className="auth-text-button" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
    </AuthPage>
  );
}
