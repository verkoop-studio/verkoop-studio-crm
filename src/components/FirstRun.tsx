import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { supabase } from "@/integrations/supabase/client";
import { getCompanyId } from "@/lib/company-context";
import { readDraft } from "@/lib/onboarding";
import { FREE_LEADS, leadsLeftOnTier, tierFor } from "@/lib/billing";
import { EmptyRow } from "@/components/kit/ui";
import { Check, Globe, Plus, Upload, UserPlus } from "@/components/kit/icons";

/*
 * Day one: a workspace with nothing in it. The same two cards as the Performance
 * dashboard: the set-up steps on the navy card with a ring, then one card that
 * says where leads come from, with the way chosen at sign-up first.
 */
export function FirstRun() {
  const still = useReducedMotion() ?? false;
  const companyId = getCompanyId();
  const draft = readDraft();

  const { data: facts } = useQuery({
    queryKey: ["first-run", companyId],
    queryFn: async () => {
      const [members, imports, leads] = await Promise.all([
        supabase.from("user_roles").select("user_id", { count: "exact", head: true }),
        supabase.from("import_batches").select("id", { count: "exact", head: true }),
        supabase.from("leads").select("id", { count: "exact", head: true }).is("deleted_at", null),
      ]);
      return {
        members: members.count ?? 1,
        imports: imports.count ?? 0,
        leads: leads.count ?? 0,
      };
    },
  });

  const free = facts ? tierFor(facts.leads).monthlyExclVat === 0 : false;
  const left = facts ? leadsLeftOnTier(facts.leads) : null;

  const steps = [
    { key: "workspace", title: "Workspace created", why: "", verb: "", to: "/settings" as const, icon: null, done: true },
    {
      key: "import",
      title: "Import your list",
      why: "A CSV from a trade show, LinkedIn or an old spreadsheet",
      verb: "Import",
      to: "/import" as const,
      icon: <Upload size={14} />,
      done: (facts?.imports ?? 0) > 0,
    },
    {
      key: "team",
      title: "Invite your team",
      why: "Everyone is included in the price",
      verb: "Invite",
      to: "/settings" as const,
      icon: <UserPlus size={14} />,
      done: (facts?.members ?? 1) > 1,
    },
    {
      key: "form",
      title: "Put the form on your site",
      why: "Leads arrive on their own",
      verb: "Get it",
      to: "/settings" as const,
      icon: <Globe size={14} />,
      done: false,
    },
  ];
  const done = steps.filter((s) => s.done);
  const open = steps.filter((s) => !s.done);
  const share = done.length / steps.length;
  const R = 22;
  const C = 2 * Math.PI * R;

  // The way the person chose at sign-up leads; adding one by hand is the default.
  const first = draft.fillWith === "csv" ? "import" : draft.fillWith === "form" ? "form" : "hand";
  const ways = {
    hand: (
      <Link key="hand" to="/leads" search={{ new: true }} className={`c-button${first === "hand" ? " primary" : ""}`}>
        <Plus size={14} />
        New lead
      </Link>
    ),
    import: (
      <Link key="import" to="/import" className={`c-button${first === "import" ? " primary" : ""}`}>
        <Upload size={14} />
        Import a list
      </Link>
    ),
    form: (
      <Link key="form" to="/settings" className={`c-button${first === "form" ? " primary" : " ghost"}`}>
        <Globe size={14} />
        Get the form
      </Link>
    ),
  };
  const rest = (["hand", "import", "form"] as const).filter((w) => w !== first);

  return (
    <div className="fr-stack">
      <motion.section
        className="c-card su-card"
        aria-label="Set-up"
        initial={still ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: still ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="su-head">
          <div className="su-ring" role="img" aria-label={`${done.length} of ${steps.length} set-up steps done`}>
            <svg viewBox="0 0 52 52" width="52" height="52" aria-hidden="true">
              <circle cx="26" cy="26" r={R} className="su-ring-track" />
              <motion.circle
                cx="26"
                cy="26"
                r={R}
                className="su-ring-fill"
                strokeDasharray={C}
                initial={still ? false : { strokeDashoffset: C }}
                animate={{ strokeDashoffset: C * (1 - share) }}
                transition={{ duration: still ? 0 : 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
              />
            </svg>
            <span>
              {done.length}
              <small>/{steps.length}</small>
            </span>
          </div>
          <div className="su-say">
            <strong>Finish setting up</strong>
            <span>{`${done.length} of ${steps.length} done`}</span>
          </div>
        </div>
        <ul className="su-chips" aria-label="Done">
          {done.map((s) => (
            <li key={s.key}>
              <Check size={11} />
              {s.title}
            </li>
          ))}
          {free && left !== null && (
            <li>
              <Check size={11} />
              {left === FREE_LEADS ? `Free until ${FREE_LEADS} leads` : `Free · ${left} of ${FREE_LEADS} leads left`}
            </li>
          )}
        </ul>
        {open.length > 0 && (
          <div className="su-list">
            <ul className="su-rows" aria-label="To do">
              {open.map((s, i) => (
                <li key={s.key} className="su-row">
                  <span className="su-open" aria-hidden="true" />
                  <span className="su-row-say">
                    <strong className="su-row-name">
                      <span className="fr-step-icon" aria-hidden="true">
                        {s.icon}
                      </span>
                      {s.title}
                    </strong>
                    <small>{s.why}</small>
                  </span>
                  <Link to={s.to} className={`c-button small su-row-go${i === 0 ? " primary" : ""}`}>
                    {s.verb}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </motion.section>

      <EmptyRow
        art="people"
        head="Your leads appear here."
        body="Add one by hand, import a list, or put the form on your site so they arrive on their own."
        action={ways[first]}
        secondary={
          <>
            {rest.map((w) => ways[w])}
          </>
        }
      />
    </div>
  );
}
