import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Building2, CornerDownLeft, CornerDownRight, Search } from "./icons";
import { NAV_ICONS } from "./nav-icons";
import { GROUPS, MORE_PAGES, type NavPage } from "./sidebar";

/**
 * Ctrl/Cmd K: jump to a page, a company or a lead by typing a few letters.
 * Opens on the shortcut from anywhere, or from the search button in the
 * sidebar. Arrow keys move, Enter goes, Escape closes. Pages come from the
 * sidebar's own map; leads are looked up by company or contact name in the
 * current company (the client sends the company with every request).
 */
export type CommandAction = {
  id: string;
  label: string;
  hint?: string;
  group: string;
  run: () => void;
  icon?: ReactNode;
};

export function useCommandHotkey(open: () => void) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
}

/** The typed words, settled for a moment, so a lookup is not sent on every key. */
function useSettled(value: string, ms = 200) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return settled;
}

/** Up to eight live leads whose company or contact matches. */
function useLeadSearch(q: string, enabled: boolean) {
  // PostgREST filter syntax uses these characters, so they are dropped from the term.
  const term = q.trim().replace(/[,()%*\\:."']/g, " ").replace(/\s+/g, " ").trim();
  return useQuery({
    queryKey: ["leads", "search", term],
    enabled: enabled && term.length >= 2,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("leads")
        .select("id, company, contact_name")
        .is("deleted_at", null)
        .or(`company.ilike.%${term}%,contact_name.ilike.%${term}%`)
        .order("updated_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data;
    },
  });
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onOpenLead,
  companies,
  currentCompany,
  onSwitch,
  actions = [],
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: NavPage) => void;
  onOpenLead: (id: string) => void;
  companies: { id: string; name: string }[];
  currentCompany: string | null;
  onSwitch: (id: string) => void;
  actions?: CommandAction[];
}) {
  const [q, setQ] = useState(""),
    [at, setAt] = useState(0),
    list = useRef<HTMLDivElement>(null),
    still = useReducedMotion() ?? false;
  const settled = useSettled(q);
  const leads = useLeadSearch(settled, open);

  const items = useMemo(() => {
    const all: CommandAction[] = [];
    const pages = [...GROUPS.flatMap((g) => g.pages), ...MORE_PAGES];
    for (const p of pages) {
      const Glyph = NAV_ICONS[p.id];
      all.push({
        id: p.id,
        label: p.label,
        hint: p.hint,
        group: "Pages",
        run: () => onNavigate(p),
        icon: Glyph ? <Glyph /> : <CornerDownRight size={14} />,
      });
    }
    all.push(...actions);
    for (const c of companies) {
      if (c.id === currentCompany) continue;
      all.push({
        id: `company-${c.id}`,
        label: c.name,
        hint: "Switch to this company",
        group: "Companies",
        run: () => onSwitch(c.id),
        icon: <Building2 size={14} />,
      });
    }
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const found = words.length
      ? all.filter((i) =>
          words.every((w) => `${i.label} ${i.hint ?? ""} ${i.group}`.toLowerCase().includes(w)),
        )
      : all;
    if (words.length && leads.data) {
      const LeadGlyph = NAV_ICONS["leads"];
      for (const l of leads.data) {
        const action: CommandAction = {
          id: `lead-${l.id}`,
          label: l.company,
          group: "Leads",
          run: () => onOpenLead(l.id),
          icon: LeadGlyph ? <LeadGlyph /> : <CornerDownRight size={14} />,
        };
        if (l.contact_name) action.hint = l.contact_name;
        found.push(action);
      }
    }
    return found;
  }, [q, leads.data, companies, currentCompany, actions, onNavigate, onSwitch, onOpenLead]);

  useEffect(() => {
    list.current?.querySelector(`[data-at="${at}"]`)?.scrollIntoView({ block: "nearest" });
  }, [at]);
  const close = () => {
    setQ("");
    setAt(0);
    onClose();
  };
  const go = (i: CommandAction | undefined) => {
    if (!i) return;
    close();
    i.run();
  };
  if (typeof document === "undefined") return null;
  let lastGroup = "";
  const searching = q.trim().length >= 2 && (settled !== q || leads.isFetching);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="c-cmd-scrim"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: still ? 0 : 0.15 }}
        >
          <motion.div
            className="c-cmd"
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            initial={still ? false : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={still ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                close();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setAt((a) => Math.min(items.length - 1, a + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setAt((a) => Math.max(0, a - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(items[at]);
              }
            }}
          >
            <label className="c-cmd-search">
              <Search size={16} aria-hidden="true" />
              <input
                autoFocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setAt(0);
                }}
                placeholder="Search pages, companies and leads"
                aria-label="Search"
                role="combobox"
                aria-expanded="true"
                aria-controls="c-cmd-list"
                aria-activedescendant={items[at] ? `cmd-${at}` : undefined}
              />
              <kbd>Esc</kbd>
            </label>
            <div className="c-cmd-list" id="c-cmd-list" role="listbox" ref={list}>
              {items.length ? (
                items.map((i, n) => {
                  const head = i.group !== lastGroup;
                  lastGroup = i.group;
                  return (
                    <div key={i.id}>
                      {head && <span className="c-cmd-group">{i.group}</span>}
                      <button
                        type="button"
                        id={`cmd-${n}`}
                        role="option"
                        aria-selected={n === at}
                        data-at={n}
                        className="c-cmd-item"
                        onMouseMove={() => {
                          if (at !== n) setAt(n);
                        }}
                        onClick={() => go(i)}
                      >
                        <span className="c-cmd-icon" aria-hidden="true">
                          {i.icon}
                        </span>
                        <span className="c-cmd-text">
                          <span translate={i.group === "Leads" || i.group === "Companies" ? "no" : undefined}>
                            {i.label}
                          </span>
                          {i.hint && <small>{i.hint}</small>}
                        </span>
                        {n === at && <CornerDownLeft size={13} className="c-cmd-enter" aria-hidden="true" />}
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="c-cmd-empty">{searching ? "Searching…" : `Nothing matches “${q}”.`}</p>
              )}
            </div>
            <div className="c-cmd-foot">
              <span>
                <kbd>↑</kbd>
                <kbd>↓</kbd> move
              </span>
              <span>
                <kbd>↵</kbd> open
              </span>
              <span>
                <kbd>Ctrl</kbd>
                <kbd>K</kbd> anywhere
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
