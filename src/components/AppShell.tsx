import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getCompanyId, switchCompany } from "@/lib/company-context";
import { resetCompanyContext } from "@/lib/company-context";
import { useCompanies } from "@/hooks/use-companies";
import { useCurrentUser } from "@/hooks/use-current-user";
import { labelFor, ROLES } from "@/lib/sales";
import { Mark, SIBLING_PRODUCT } from "@/components/brand";
import { useServerFn } from "@tanstack/react-start";
import { getCurrentExportToken } from "@/lib/current-export-token.functions";
import { DashboardIcon, LeadsIcon, FlowIcon, DocumentsIcon } from "@/components/nav-icons";
import { initialsOf } from "@/components/sales-ui";
import { ThemeSwitch } from "@/components/theme";

/*
 * The frame of every signed-in screen.
 *
 * The sidebar sits straight on the canvas: the company you are working in at
 * the top, the four sections, and your account docked at the foot. The page
 * is one inset panel beside it. On a phone the sections move to a tab bar at
 * the bottom, in reach of a thumb, and the company and account sit in a
 * header that stays put.
 */
const NAV = [
  { to: "/dashboard", label: "Dashboard", Icon: DashboardIcon, counted: false },
  { to: "/leads", label: "Leads", Icon: LeadsIcon, counted: true },
  { to: "/prospectflow", label: "Prospectflow", Icon: FlowIcon, counted: false },
  { to: "/documents", label: "Quotes and contracts", Icon: DocumentsIcon, counted: false },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const leadCount = useLeadCount();

  return (
    <div className="vsp-shell">
      <aside aria-label="Sidebar" className="vsp-side">
        <CompanySwitcher />

        <nav className="vsp-nav vsp-nav-group" aria-label="Sections">
          <span className="vsp-nav-label">Sales</span>
          {NAV.map(({ to, label, Icon, counted }) => (
            <Link key={to} to={to} className="vsp-nav-item">
              <span className="vsp-nav-icon">
                <Icon />
              </span>
              <span className="vsp-nav-text">{label}</span>
              {counted && leadCount != null && <span className="vsp-nav-count">{leadCount}</span>}
            </Link>
          ))}
        </nav>

        <div className="vsp-side-foot">
          <PerformancePitch />
          <AccountDock />
        </div>
      </aside>

      <div className="vsp-main">
        <header className="vsp-phone-head">
          <Link to="/dashboard" aria-label="Verkoop Studio Sales" className="flex shrink-0">
            <Mark size={28} />
          </Link>
          <CompanySwitcher />
          <AccountDock compact />
        </header>

        <main className="vsp-page">{children}</main>
      </div>

      <nav aria-label="Sections" className="vsp-nav vsp-tabbar">
        {NAV.map(({ to, label, Icon, counted }) => (
          <Link key={to} to={to} className="vsp-tab">
            <Icon size={20} />
            <span>{label === "Quotes and contracts" ? "Quotes" : label}</span>
            {counted && leadCount != null && <span className="vsp-nav-count">{leadCount}</span>}
          </Link>
        ))}
      </nav>
    </div>
  );
}

/*
 * The one thing this product cannot tell you, at the foot of every screen.
 *
 * The CRM knows a lead arrived through an ad or the website form. It does not
 * know which ad, which post or which search brought it, because nothing on the
 * customer's site tells it. That is the sibling product's whole job, so the
 * card earns its place by counting the leads in this workspace that have the
 * gap, and says nothing at all when there are none.
 *
 * Admin only: the connection state behind it is admin-read, and buying a
 * second product is an admin's call either way.
 */
function PerformancePitch() {
  const { data: user } = useCurrentUser();
  const isAdmin = user?.roles.includes("admin") ?? false;
  const fetchToken = useServerFn(getCurrentExportToken);

  const { data: connection } = useQuery({
    queryKey: ["current-export-token"],
    enabled: isAdmin,
    queryFn: () => fetchToken({ data: undefined }),
  });

  const { data: unattributed } = useQuery({
    queryKey: ["leads", "unattributed"],
    enabled: isAdmin && connection != null && !connection.token,
    staleTime: 300_000,
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
      const { count, error } = await supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .is("deleted_at", null)
        .is("campaign", null)
        .in("source", ["ads", "website"])
        .gte("created_at", since);
      if (error) throw error;
      return count ?? 0;
    },
  });

  if (!isAdmin || connection?.token || !unattributed) return null;

  return (
    <aside aria-label={SIBLING_PRODUCT} className="vsp-pitch">
      <span className="text-[12px] font-semibold text-ink">
        {`${unattributed} ${unattributed === 1 ? "lead" : "leads"} with no campaign on them`}
      </span>
      {/* One text node, not three: a sentence split by an interpolation never
          reaches the translator, because it arrives in pieces. */}
      <span className="text-[11px] leading-[1.55] text-body-quiet">
        {`They came from an ad or your site in the last 30 days. This app cannot tell you which ad, post or search brought them. ${SIBLING_PRODUCT} can.`}
      </span>
      <a
        href="https://verkoop.studio/contact?platform=dashboard"
        target="_blank"
        rel="noreferrer"
        className="vsp-btn vsp-btn-quiet-raised w-full"
      >
        Show me where they came from
      </a>
    </aside>
  );
}

/** The badge beside Leads. A count, not a page of rows. */
function useLeadCount() {
  const { data } = useQuery({
    queryKey: ["leads", "count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .is("deleted_at", null);
      if (error) throw error;
      return count ?? 0;
    },
    refetchInterval: 60_000,
  });
  return data ?? null;
}

function usePendingRequests() {
  const { data: user } = useCurrentUser();
  const isAdmin = user?.roles.includes("admin") ?? false;
  const { data = 0 } = useQuery({
    queryKey: ["account-requests", "count"],
    enabled: isAdmin,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("account_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      if (error) throw error;
      return count ?? 0;
    },
  });
  return data;
}

/** Open state for a menu that closes on a click outside it or on Escape. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return { open, setOpen, wrap };
}

function Chevron() {
  return (
    <svg
      className="vsp-chev"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CompanyMark({ name, size = 28 }: { name: string | null | undefined; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="vsp-tile"
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.38)) }}
    >
      {initialsOf(name, "VS")}
    </span>
  );
}

/**
 * The company you are working in, at the top of the sidebar. Every lead,
 * document and person below it belongs to this company; switching reloads
 * the workspace for the other one.
 */
function CompanySwitcher() {
  const { open, setOpen, wrap } = usePopover();
  const { data: user } = useCurrentUser();
  const { data: companies = [] } = useCompanies();
  const currentId = getCompanyId();
  const current = companies.find((company) => company.id === currentId);
  const role = current?.role ? labelFor(ROLES, current.role) : null;

  return (
    <div className="vsp-company" ref={wrap}>
      <button
        type="button"
        className="vsp-company-btn"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(!open)}
      >
        <CompanyMark name={current?.name ?? null} />
        <span className="vsp-company-text">
          {current ? <strong translate="no">{current.name}</strong> : <strong>Loading…</strong>}
          <span>{role ?? "Company"}</span>
        </span>
        <Chevron />
      </button>

      {open && (
        <div className="vsp-pop" role="group" aria-label="Switch company">
          <span className="vsp-pop-label">Switch company</span>
          {companies.map((company) => {
            const on = company.id === currentId;
            return (
              <button
                key={company.id}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => {
                  setOpen(false);
                  if (user && !on) switchCompany(user.id, company.id);
                }}
                className="vsp-pop-item"
              >
                <CompanyMark name={company.name} size={22} />
                <span translate="no" className="min-w-0 flex-1 truncate">
                  {company.name}
                </span>
                {on && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * You, docked at the foot of the sidebar on the navy fill. It grows up into
 * the account menu: who you are, Settings (with the people waiting for an
 * account), the theme, and signing out.
 */
function AccountDock({ compact = false }: { compact?: boolean }) {
  const { open, setOpen, wrap } = usePopover();
  const { data: user } = useCurrentUser();
  const pending = usePendingRequests();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const name = user?.fullName ?? user?.email ?? "";
  const firstName = name.split(/[\s@]/)[0] || "You";
  const role = user?.roles[0] ? labelFor(ROLES, user.roles[0]) : "Sales rep";

  const signOut = async () => {
    await supabase.auth.signOut();
    resetCompanyContext();
    queryClient.clear();
    navigate({ to: "/auth" });
  };

  return (
    <div className="vsp-me" ref={wrap}>
      {open && (
        <div className={compact ? "vsp-pop" : "vsp-pop up"} role="group" aria-label="Account">
          <div className="vsp-me-card">
            <strong translate="no">{name || firstName}</strong>
            {user?.email && user.email !== name && <span translate="no">{user.email}</span>}
            <span className="vsp-me-role">{role}</span>
          </div>
          <Link to="/settings" onClick={() => setOpen(false)} className="vsp-pop-item">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
              <circle cx="9" cy="7" r="2.1" fill="currentColor" stroke="none" />
              <circle cx="15" cy="12" r="2.1" fill="currentColor" stroke="none" />
              <circle cx="11" cy="17" r="2.1" fill="currentColor" stroke="none" />
            </svg>
            Settings
            {pending > 0 && <span className="vsp-pop-badge">{pending}</span>}
          </Link>
          <div className="vsp-me-theme">
            <span>Appearance</span>
            <ThemeSwitch />
          </div>
          <span aria-hidden="true" className="vsp-pop-rule" />
          <button type="button" onClick={signOut} className="vsp-pop-item danger">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" />
              <path d="m16 16 4-4-4-4M20 12H9" />
            </svg>
            Sign out
          </button>
        </div>
      )}

      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={compact ? "Account" : undefined}
        onClick={() => setOpen(!open)}
        className="vsp-me-btn"
      >
        {/*
         * People waiting for an account are marked on the avatar, not beside
         * the name: the number itself is in the menu, next to Settings, where
         * the requests are handled.
         */}
        <span className="vsp-avatar" aria-hidden="true">
          {initialsOf(name, "VS")}
          {pending > 0 && !open && <span className="vsp-avatar-dot" />}
        </span>
        {!compact && (
          <>
            <span className="vsp-me-text">
              <strong translate="no">{firstName}</strong>
              <span>{role}</span>
            </span>
            <svg
              className="vsp-chev"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 15 6-6 6 6" />
            </svg>
          </>
        )}
        {pending > 0 && !open && (
          <span className="sr-only">
            {pending === 1
              ? "1 person is waiting for an account"
              : `${pending} people are waiting for an account`}
          </span>
        )}
      </button>
    </div>
  );
}
