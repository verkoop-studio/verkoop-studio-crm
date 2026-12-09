import { usePipelineLeads } from "@/hooks/use-pipeline-leads";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getCompanyId, switchCompany } from "@/lib/company-context";
import { resetCompanyContext } from "@/lib/company-context";
import { useCompanies } from "@/hooks/use-companies";
import { useCurrentUser } from "@/hooks/use-current-user";
import { labelFor, ROLES } from "@/lib/sales";
import { Menu, UserPlus } from "@/components/kit/icons";
import { Sidebar, type NavPage, type SidebarCompany } from "@/components/kit/sidebar";
import { CommandPalette, useCommandHotkey, type CommandAction } from "@/components/kit/command";
import { PageLoader } from "@/components/auth/page-loader";

/*
 * The frame of every signed-in screen.
 *
 * The sidebar sits straight on the canvas: the company you are working in at
 * the top, the pages, and your account at the foot. The page is one inset
 * panel beside it. The sidebar folds to a rail of icons (kept per browser),
 * and on a phone it is a drawer opened from a small bar above the page.
 * Ctrl/Cmd K opens the search from anywhere.
 */
const RAIL_KEY = "crm-sidebar-rail";

/** The page a path belongs to. Prospectflow and import live under Leads. */
function viewOf(pathname: string) {
  const first = pathname.split("/")[1] ?? "";
  if (first === "prospectflow" || first === "import") return "leads";
  if (first === "connect") return "settings";
  return first;
}

export function AppShell({ children }: { children: ReactNode }) {
  const leadCount = useLeadCount();
  const pending = usePendingRequests();
  const overdue = useOverdueSteps();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // The page on screen lags the one clicked while its code loads. Until it
  // catches up the panel shows a placeholder, never the page you just left.
  const shown = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  });
  const loading = pathname !== shown;
  // A page that is ready within a blink swaps straight in, with no flash.
  const [arriving, setArriving] = useState(false);
  useEffect(() => {
    if (!loading) return setArriving(false);
    const wait = window.setTimeout(() => setArriving(true), 90);
    return () => window.clearTimeout(wait);
  }, [loading]);
  const { data: user } = useCurrentUser();
  const { data: companies = [] } = useCompanies();

  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(RAIL_KEY) === "1");
    } catch {
      /* storage blocked: the sidebar starts open */
    }
  }, []);
  const collapse = (v: boolean) => {
    setCollapsed(v);
    try {
      window.localStorage.setItem(RAIL_KEY, v ? "1" : "0");
    } catch {
      /* the choice lasts for this page only */
    }
  };
  // The drawer closes whenever the page changes.
  useEffect(() => setDrawer(false), [pathname]);

  // Fetch every page's code once the first one is up, so a click on the
  // sidebar has nothing left to download.
  useEffect(() => {
    const warm = () => {
      for (const to of ["/dashboard", "/coming-up", "/leads", "/documents", "/activities", "/team", "/forecast", "/sources", "/settings", "/prospectflow", "/import"])
        void router.preloadRoute({ to }).catch(() => undefined);
    };
    const idle = window.requestIdleCallback?.(warm) ?? window.setTimeout(warm, 600);
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [router]);

  const openSearch = useCallback(() => setSearch(true), []);
  useCommandHotkey(openSearch);

  const currentId = getCompanyId();
  const list: SidebarCompany[] = companies.map((c) => ({
    id: c.id,
    name: c.name,
    role: c.role ? labelFor(ROLES, c.role) : null,
  }));
  const current = list.find((c) => c.id === currentId) ?? null;

  const name = user?.fullName ?? user?.email ?? "";
  const role = user?.roles[0] ? labelFor(ROLES, user.roles[0]) : "Sales rep";

  const go = useCallback(
    (page: NavPage) => {
      setDrawer(false);
      void navigate({ to: page.to });
    },
    [navigate],
  );
  const openLead = useCallback(
    (id: string) => void navigate({ to: "/leads", search: { lead: id } }),
    [navigate],
  );

  /* Switching reloads the workspace for the other company. The splash goes up
     first, so the old company's pages are not seen while the new one opens. */
  const switchTo = useCallback(
    (id: string) => {
      if (!user || id === currentId) return;
      const target = companies.find((c) => c.id === id);
      setSwitching(target?.name ?? "the company");
      window.requestAnimationFrame(() => switchCompany(user.id, id));
    },
    [user, currentId, companies],
  );

  const signOut = async () => {
    await supabase.auth.signOut();
    resetCompanyContext();
    queryClient.clear();
    navigate({ to: "/auth" });
  };

  const [actions] = useState<CommandAction[]>(() => [
    {
      id: "new-lead",
      label: "Add a lead",
      group: "Actions",
      run: () => void navigate({ to: "/leads", search: { new: true } }),
      icon: <UserPlus size={14} />,
    },
  ]);

  if (switching) return <PageLoader label={`Opening ${switching}`} />;

  return (
    <div className={`c-shell ${collapsed ? "railed" : ""}`}>
      <Sidebar
        view={viewOf(pathname)}
        navigate={go}
        company={current}
        companies={list}
        user={{ displayName: name || "You", email: user?.email ?? "", role }}
        collapsed={collapsed}
        onCollapse={collapse}
        open={drawer}
        onSwitch={switchTo}
        onSearch={openSearch}
        onSignOut={() => void signOut()}
        badges={{ "coming-up": overdue || undefined, leads: leadCount ?? undefined, settings: pending || undefined }}
        onInvite={() => void router.navigate({ to: "/settings", search: { tab: "team" } })}
      />
      {drawer && <button type="button" className="c-scrim" aria-label="Close menu" onClick={() => setDrawer(false)} />}
      <div className="c-main">
        <header className="c-head c-head-phone">
          <div className="c-head-row">
            <button
              type="button"
              className="c-icon-button c-menu-btn"
              aria-label="Open menu"
              onClick={() => setDrawer(true)}
            >
              <Menu size={17} />
            </button>
            <div className="c-head-title">
              <strong translate="no">{current?.name ?? ""}</strong>
            </div>
          </div>
        </header>
        <main key={loading && arriving ? `to:${pathname}` : shown} className="c-page">
          {loading && arriving ? <PagePlaceholder /> : children}
        </main>
      </div>
      <CommandPalette
        open={search}
        onClose={() => setSearch(false)}
        onNavigate={go}
        onOpenLead={openLead}
        companies={list}
        currentCompany={currentId}
        onSwitch={switchTo}
        actions={actions}
      />
    </div>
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

/** People waiting for an account: a badge on Settings, for admins. */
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

/** Stands in for a page whose code is still on its way. */
function PagePlaceholder() {
  return (
    <div role="status" aria-label="Loading" style={{ display: "grid", gap: 18 }}>
      <span className="sk sk-title" />
      <span className="sk sk-line short" />
      <span className="sk" style={{ height: 96, borderRadius: 14 }} />
      <span className="sk" style={{ height: 260, borderRadius: 14, animationDelay: "80ms" }} />
    </div>
  );
}

/** Open leads whose next step is past its day: the red count on Coming up. Reads the shared leads cache. */
function useOverdueSteps() {
  const { data = [] } = usePipelineLeads();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cutoff = today.getTime();
  return data.filter(
    (lead) =>
      lead.next_step_at &&
      lead.stage !== "won" &&
      lead.stage !== "lost" &&
      new Date(`${lead.next_step_at.slice(0, 10)}T00:00:00`).getTime() < cutoff,
  ).length;
}
