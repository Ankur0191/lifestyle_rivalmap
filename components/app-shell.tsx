"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity, ArrowUpRight, Bell, Building2, ChevronDown, Command, FileSearch,
  FileText, Globe, Layers3, Menu, Moon, Network, Orbit, Search, Settings,
  Sun, Target, Terminal, X, Zap, type LucideIcon
} from "lucide-react";

type NavItem = { label: string; href: string; icon: LucideIcon; hint?: string };

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Command",
    items: [
      { label: "Command Terminal", href: "/", icon: Terminal, hint: "Overview" },
      { label: "Opportunity Radar", href: "/opportunities", icon: Target, hint: "Discover" },
      { label: "Competitor War Room", href: "/competitors", icon: Building2, hint: "Monitor" },
      { label: "Global Markets", href: "/markets", icon: Globe, hint: "Explore" },
      { label: "Relationship Graph", href: "/relationships", icon: Network, hint: "Connect" }
    ]
  },
  {
    label: "Intelligence",
    items: [
      { label: "12 Intelligence Systems", href: "/intelligence", icon: Orbit, hint: "Pillars" },
      { label: "Evidence Explorer", href: "/evidence", icon: FileSearch, hint: "Sources" },
      { label: "Executive Reports", href: "/reports", icon: FileText, hint: "Briefings" }
    ]
  },
  {
    label: "System",
    items: [
      { label: "Service Registry", href: "/registry", icon: Layers3, hint: "18 services" },
      { label: "Workspace Settings", href: "/settings", icon: Settings, hint: "Configure" }
    ]
  }
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const commandInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("rivalmap-theme");
    if (saved === "dark" || saved === "light") setTheme(saved);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem("rivalmap-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (commandOpen) commandInput.current?.focus();
    else setCommandQuery("");
  }, [commandOpen]);

  const allItems = useMemo(() => navGroups.flatMap((group) => group.items), []);
  const filteredItems = allItems.filter((item) =>
    item.label.toLowerCase().includes(commandQuery.toLowerCase())
  );

  const navigate = (href: string) => {
    router.push(href);
    setCommandOpen(false);
    setMobileOpen(false);
  };

  return (
    <div className="app-frame">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <Link href="/" className="brand-lockup" onClick={() => setMobileOpen(false)}>
          <span className="brand-symbol"><Orbit size={19} strokeWidth={1.7} /></span>
          <span className="brand-wordmark">RIVALMAP</span>
          <span className="brand-divider">/</span>
          <span className="brand-workspace">ASPIRE</span>
        </Link>

        <div className="workspace-switcher">
          <div className="workspace-avatar">A</div>
          <div className="workspace-switch-copy">
            <span className="workspace-label">ACTIVE WORKSPACE</span>
            <span className="workspace-name">Aspire Lifestyles</span>
          </div>
          <ChevronDown size={14} className="muted-icon" />
        </div>

        <nav className="side-navigation" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`nav-link ${active ? "nav-link-active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon size={16} strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {active && <span className="nav-active-mark" />}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="workspace-region">
            <Globe size={14} />
            <span>Global coverage</span>
            <span className="region-dot" />
          </div>
          <div className="sidebar-footnote">INTELLIGENCE, WITHOUT THE NOISE.</div>
        </div>
      </aside>

      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
              <Menu size={18} />
            </button>
            <div className="breadcrumb">
              <span>ASPIRE GLOBAL</span>
              <span className="breadcrumb-slash">/</span>
              <span className="breadcrumb-current">{navGroups.flatMap((group) => group.items).find((item) => item.href === pathname)?.label ?? (pathname.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ") || "Command Terminal")}</span>
            </div>
          </div>
          <div className="topbar-actions">
            <button className="command-trigger" onClick={() => setCommandOpen(true)} aria-label="Open command palette">
              <Search size={14} />
              <span>Search anything</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="topbar-separator" />
            <button
              className="theme-toggle"
              onClick={() => setTheme((current) => current === "light" ? "dark" : "light")}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            >
              {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
              <span>{theme === "light" ? "Dark" : "Light"}</span>
            </button>
            <button className="icon-button notification-button" aria-label="Notifications">
              <Bell size={17} />
            </button>
            <div className="user-avatar" title="Aspire workspace">A</div>
          </div>
        </header>

        <main className="main-content">{children}</main>
        <footer className="app-footer">
          <span>RIVALMAP / ASPIRE GLOBAL</span>
          <span><span className="footer-dot" /> FRONTEND FOUNDATION · BACKEND NOT CONNECTED</span>
        </footer>
      </div>

      {commandOpen && (
        <div className="command-overlay" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCommandOpen(false);
        }}>
          <section className="command-dialog" role="dialog" aria-modal="true" aria-label="Rivalmap command palette">
            <div className="command-dialog-input">
              <Search size={18} />
              <input
                ref={commandInput}
                value={commandQuery}
                onChange={(event) => setCommandQuery(event.target.value)}
                placeholder="Go to a screen or search the workspace..."
                onKeyDown={(event) => {
                  if (event.key === "Enter" && filteredItems[0]) navigate(filteredItems[0].href);
                }}
              />
              <button className="icon-button" onClick={() => setCommandOpen(false)} aria-label="Close command palette"><X size={16} /></button>
            </div>
            <div className="command-results-label">NAVIGATION</div>
            <div className="command-results">
              {filteredItems.length ? filteredItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button className="command-result" key={item.href} onClick={() => navigate(item.href)}>
                    <Icon size={16} />
                    <span>{item.label}</span>
                    <ArrowUpRight size={14} className="command-result-arrow" />
                  </button>
                );
              }) : <div className="command-empty">No matching screens. Intelligence search will be connected in a later phase.</div>}
            </div>
            <div className="command-dialog-foot"><span>Rivalmap command palette</span><span>ESC to close</span></div>
          </section>
        </div>
      )}
    </div>
  );
}
