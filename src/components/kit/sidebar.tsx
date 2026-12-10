import { useEffect, useRef, useState, type ComponentType } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ARRIVE, GROW } from "./morph";
import { Check, ChevronDown, ChevronLeft, Search, UserPlus } from "./icons";
import { NAV_ICONS } from "./nav-icons";
import { Avatar } from "./avatar";
import { AccountMenu } from "./account-menu";
import { DockLens, useDock } from "@/components/bencho/dock";

/**
 * The sidebar: the company you are working in at the top, the CRM's pages in
 * two groups, and who is signed in at the foot.
 *
 * Only the current page has a surface (a raised plate); it slides from row to
 * row with a spring. Collapsed, the sidebar is a rail of icons with their names
 * on hover, and the icons swell toward the pointer like a dock. The choice is
 * kept per browser by the caller. On a phone it is a drawer over the page.
 */

export type NavPage = { id: string; label: string; hint: string; to: NavPath };
export type NavPath =
  | "/dashboard"
  | "/coming-up"
  | "/leads"
  | "/documents"
  | "/activities"
  | "/team"
  | "/forecast"
  | "/sources"
  | "/settings"
  | "/prospectflow"
  | "/import";

export const GROUPS: readonly { label: string; pages: readonly NavPage[] }[] = [
  {
    label: "Sales",
    pages: [
      { id: "dashboard", label: "Dashboard", hint: "Pipeline, inflow and what to do today.", to: "/dashboard" },
      { id: "coming-up", label: "Coming up", hint: "Next steps by the day they are due.", to: "/coming-up" },
      { id: "leads", label: "Leads", hint: "Every lead, its stage and its owner.", to: "/leads" },
      { id: "documents", label: "Documents", hint: "Quotes and contracts.", to: "/documents" },
    ],
  },
  {
    label: "Insights",
    pages: [
      { id: "activities", label: "Activities", hint: "Every call, email and meeting logged.", to: "/activities" },
      { id: "team", label: "Team", hint: "Who works which leads, and what they won.", to: "/team" },
      { id: "forecast", label: "Forecast", hint: "The pipeline weighted by stage.", to: "/forecast" },
      { id: "sources", label: "Sources", hint: "Where leads come from and how they end.", to: "/sources" },
    ],
  },
  {
    label: "Workspace",
    pages: [{ id: "settings", label: "Settings", hint: "Company, team and connections.", to: "/settings" }],
  },
];

/** Pages reachable from the search but not listed in the sidebar. */
export const MORE_PAGES: readonly NavPage[] = [
  { id: "prospectflow", label: "Board", hint: "Leads by stage. Drag a card to move it.", to: "/prospectflow" },
  { id: "import", label: "Import leads", hint: "Bring leads in from a spreadsheet.", to: "/import" },
];

export type SidebarCompany = { id: string; name: string; role: string | null };
export type SidebarUser = { displayName: string; email: string; avatar?: string | null; role: string };

/** Pages whose count is something to act on: drawn red, not grey. */
const ALERT_BADGES = new Set(["coming-up"]);

const SPRING = { type: "spring" as const, stiffness: 500, damping: 38, mass: 0.7 };
/* the menu's reveal: a clip that opens away from the control, reaching past the box so the shadow is not cut */
const DOWN_SHUT = "inset(-24px -40px 100% -40px round 12px)",
  OPEN = "inset(-24px -40px -60px -40px round 12px)";

export function Sidebar({
  view,
  navigate,
  company,
  companies,
  user,
  collapsed,
  onCollapse,
  open,
  onSwitch,
  onSearch,
  onSignOut,
  badges = {},
  onInvite,
}: {
  view: string;
  navigate: (page: NavPage) => void;
  company: SidebarCompany | null;
  companies: SidebarCompany[];
  user: SidebarUser;
  collapsed: boolean;
  onCollapse: (v: boolean) => void;
  open: boolean;
  onSwitch: (id: string) => void;
  onSearch: () => void;
  onSignOut: () => void;
  badges?: Record<string, number | undefined>;
  onInvite?: () => void;
}) {
  const still = useReducedMotion() ?? false;
  const [switcher, setSwitcher] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  // The rail is a dock: its icons swell toward the pointer. It rests while a menu is open, and under 900px the rail is a drawer.
  const dock = useDock<HTMLElement>(collapsed, { media: "(min-width:901px)", quiet: "[data-open]" });
  useEffect(() => {
    if (!switcher) return;
    const away = (e: PointerEvent) => {
      if (!top.current?.contains(e.target as Node)) setSwitcher(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSwitcher(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [switcher]);

  const name = company?.name ?? "Loading…";
  const settings = GROUPS.flatMap((g) => g.pages).find((p) => p.id === "settings");

  return (
    <aside ref={dock} className={`c-side ${open ? "open" : ""} ${collapsed ? "rail" : ""}`} aria-label="Main">
      <button
        type="button"
        className="c-side-handle"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!collapsed}
        onClick={() => onCollapse(!collapsed)}
      >
        <ChevronLeft size={12} />
      </button>
      <div className="c-side-top" ref={top}>
        <div className="c-biz-dock" data-open={switcher || undefined}>
          <motion.button
            type="button"
            className="c-biz"
            aria-expanded={switcher}
            aria-haspopup="menu"
            onClick={() => setSwitcher(!switcher)}
            data-tip={collapsed && !switcher ? name : undefined}
            {...(still ? {} : { whileTap: { scale: 0.975 } })}
          >
            <Avatar name={name} size={22} square />
            <span className="c-biz-name">
              <strong translate="no">{name}</strong>
              <span>{company?.role ?? "Company"}</span>
            </span>
            <ChevronDown size={12} className="c-biz-chev" aria-hidden="true" />
          </motion.button>
          <AnimatePresence>
            {switcher && (
              <motion.div
                key="pop"
                className="c-biz-pop"
                initial={still ? { opacity: 0 } : { opacity: 0, y: -10, clipPath: DOWN_SHUT }}
                animate={{ opacity: 1, y: 0, clipPath: OPEN }}
                exit={
                  still
                    ? { opacity: 0 }
                    : { opacity: 0, y: -6, clipPath: DOWN_SHUT, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }
                }
                transition={still ? { duration: 0 } : { ...GROW, opacity: { duration: 0.08 } }}
              >
                <motion.div
                  className="c-biz-body"
                  role="menu"
                  initial={still ? false : { opacity: 0, x: -10, y: -14 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={still ? { duration: 0 } : ARRIVE}
                >
                  <span className="c-menu-group">Companies</span>
                  {companies.map((c) => {
                    const on = c.id === company?.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className="c-biz-row"
                        role="menuitem"
                        aria-current={on || undefined}
                        onClick={() => {
                          setSwitcher(false);
                          if (!on) onSwitch(c.id);
                        }}
                      >
                        <Avatar name={c.name} size={30} square />
                        <span className="c-biz-row-text">
                          <strong translate="no">{c.name}</strong>
                          {c.role && <small>{c.role}</small>}
                        </span>
                        {on && <Check size={14} className="c-biz-row-on" />}
                      </button>
                    );
                  })}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="c-side-tools">
          <button
            type="button"
            className="c-side-search"
            onClick={onSearch}
            data-dock=""
            data-tip={collapsed ? "Search (Ctrl K)" : undefined}
          >
            <Search size={14} aria-hidden="true" />
            {collapsed && <DockLens />}
            <span>Search</span>
            <kbd>Ctrl K</kbd>
          </button>
        </div>
      </div>

      <nav className="c-nav">
        {GROUPS.map((g) => (
          <div key={g.label} className="c-nav-group">
            {collapsed ? (
              <span className="c-nav-rule" aria-hidden="true" />
            ) : (
              <span className="c-nav-label bn-dock-ride" data-dock="">
                {g.label}
              </span>
            )}
            {g.pages.map((p) => {
              const Icon: ComponentType | undefined = NAV_ICONS[p.id];
              const on = view === p.id;
              const badge = badges[p.id];
              return (
                <button
                  key={p.id}
                  type="button"
                  className="c-nav-item"
                  aria-current={on ? "page" : undefined}
                  onClick={() => navigate(p)}
                  data-dock=""
                  data-tip={collapsed ? p.label : undefined}
                >
                  {on && (
                    <motion.span
                      layoutId="c-nav-plate"
                      className="c-nav-plate bn-dock-ride"
                      transition={still ? { duration: 0 } : SPRING}
                    />
                  )}
                  <span className="c-nav-icon bn-dock-glyph bn-dock-ink" aria-hidden="true">
                    {Icon && <Icon />}
                  </span>
                  <span className="c-nav-text">{p.label}</span>
                  {badge != null && badge > 0 && (
                    <span className="c-nav-count bn-dock-ride" data-alert={ALERT_BADGES.has(p.id) || undefined}>
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="c-side-foot">
        {onInvite && (
          <button type="button" className="c-nav-item c-side-invite" onClick={onInvite} data-tip={collapsed ? "Invite teammates" : undefined}>
            <span className="c-nav-icon" aria-hidden="true">
              <UserPlus size={14} />
            </span>
            <span className="c-nav-text">Invite teammates</span>
          </button>
        )}
        <AccountMenu
          user={user}
          rail={collapsed}
          onAccount={() => settings && navigate(settings)}
          requests={badges["settings"] ?? 0}
          onSignOut={onSignOut}
        />
      </div>
    </aside>
  );
}
