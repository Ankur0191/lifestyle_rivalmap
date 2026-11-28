"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, HelpCircle, Menu, Building2, LogOut, ArrowUpRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { ServerUser } from "@/lib/auth/types";
import { getInitials } from "@/lib/auth/types";
import { NotificationBell } from "@/components/notifications/NotificationCenter";
import WorkspaceThemeSwitcher from "./WorkspaceThemeSwitcher";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";

const QUICK_LINKS = [
  { label: "Executive briefing", href: "/", keywords: "signals intelligence overview brief" },
  { label: "Competitors & market landscape", href: "/competitors", keywords: "companies competition market map" },
  { label: "Market developments", href: "/news", keywords: "news contracts acquisitions partnerships launches" },
  { label: "Leadership & governance", href: "/governance", keywords: "board executives shareholders" },
  { label: "Financial intelligence", href: "/financials", keywords: "revenue finance results disclosures" },
  { label: "Talent & workforce", href: "/hiring", keywords: "jobs recruitment linkedin talent" },
  { label: "Digital & technology", href: "/technology", keywords: "technology software digital innovation" },
  { label: "Opportunity canvas", href: "/canvas", keywords: "opportunities strategic implications canvas" },
  { label: "Workspace settings", href: "/settings", keywords: "theme priorities monitoring alerts" },
  { label: "Team & permissions", href: "/team", keywords: "workspace users members roles access" },
];

interface TopbarProps {
  toggleSidebar: () => void;
  serverUser?: ServerUser | null;
}

export default function Topbar({ toggleSidebar, serverUser }: TopbarProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchingCompetitors = useMemo(() => {
    if (!normalizedQuery) return [];
    return MOCK_COMPETITORS.filter((competitor) =>
      [competitor.name, competitor.slug, competitor.domain, competitor.description]
        .some((value) => String(value ?? "").toLowerCase().includes(normalizedQuery))
    ).slice(0, 5);
  }, [normalizedQuery]);

  const matchingLinks = useMemo(() => {
    if (!normalizedQuery) return QUICK_LINKS.slice(0, 4);
    return QUICK_LINKS.filter((item) =>
      `${item.label} ${item.keywords}`.toLowerCase().includes(normalizedQuery)
    ).slice(0, 4);
  }, [normalizedQuery]);

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
      }
    };
    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  useEffect(() => {
    const syncSearch = (event: Event) => {
      const custom = event as CustomEvent<string>;
      setSearchQuery(custom.detail ?? "");
    };
    window.addEventListener("rivalmap:global-search", syncSearch);
    return () => window.removeEventListener("rivalmap:global-search", syncSearch);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [searchOpen]);

  const openPage = (href: string) => {
    setSearchOpen(false);
    setSearchQuery("");
    router.push(href);
  };

  const runGlobalSearch = () => {
    const query = searchQuery.trim();
    if (!query) {
      setSearchOpen(true);
      return;
    }
    const exactCompany = MOCK_COMPETITORS.find((competitor) =>
      [competitor.name, competitor.slug, competitor.domain]
        .some((value) => String(value ?? "").toLowerCase() === query.toLowerCase())
    ) ?? matchingCompetitors[0];

    setSearchOpen(false);
    if (exactCompany) {
      router.push(`/competitors/${encodeURIComponent(exactCompany.slug)}`);
      setSearchQuery("");
      return;
    }

    // The Intel page listens for this event when already mounted and reads
    // the URL parameter on navigation when it mounts from another page.
    window.dispatchEvent(new CustomEvent("rivalmap:global-search", { detail: query }));
    router.push(`/?search=${encodeURIComponent(query)}`);
  };
  const displayName = serverUser?.member?.profile.fullName ?? serverUser?.email ?? "–";
  const initials = getInitials(
    serverUser?.member?.profile.fullName ?? null,
    serverUser?.email
  );

  async function handleSignOut() {
    if (!SUPABASE_CONFIGURED) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-8 z-10 shrink-0">
      <div className="flex items-center gap-4 flex-1">
        <button
          onClick={toggleSidebar}
          className="p-2 -ml-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition-colors"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <div ref={searchRef} className="relative max-w-lg w-full hidden sm:block group">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-[18px] w-[18px] text-gray-400 group-focus-within:text-[var(--color-brand-primary)] transition-colors" />
          </div>
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(event) => { setSearchQuery(event.target.value); setSearchOpen(true); }}
            onKeyDown={(event) => {
              if (event.key === "Enter") { event.preventDefault(); runGlobalSearch(); }
              if (event.key === "Escape") { setSearchOpen(false); setSearchQuery(""); }
            }}
            aria-label="Search competitors, intelligence and workspace pages"
            aria-expanded={searchOpen}
            aria-controls="topbar-search-results"
            className="block w-full pl-10 pr-10 py-2 border-none bg-gray-50/80 hover:bg-gray-100 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-200 focus:bg-white text-[13px] font-medium transition-all"
            placeholder="Search competitors, intelligence, markets..."
          />
          {searchQuery && (
            <button type="button" aria-label="Clear search query" onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {searchOpen && (
            <div id="topbar-search-results" role="listbox" aria-label="Search suggestions" className="absolute left-0 right-0 top-full z-[100] mt-2 max-h-[min(70vh,520px)] overflow-y-auto rounded-xl border border-slate-200 bg-white py-2 shadow-2xl">
              {matchingCompetitors.length > 0 && (
                <>
                  <p className="px-4 pb-1 pt-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">Competitors</p>
                  {matchingCompetitors.map((competitor) => (
                    <button key={competitor.slug} type="button" role="option" aria-selected={false} onClick={() => openPage(`/competitors/${encodeURIComponent(competitor.slug)}`)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-blue-50 focus-visible:bg-blue-50 focus-visible:outline-none">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[10px] font-black text-blue-700">{competitor.name.slice(0, 2).toUpperCase()}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-extrabold text-slate-900">{competitor.name}</span>
                        <span className="block truncate text-[10px] text-slate-500">{competitor.domain || "Competitor intelligence profile"}</span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  ))}
                </>
              )}
              <p className="px-4 pb-1 pt-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400">{normalizedQuery ? "Navigate" : "Quick access"}</p>
              {matchingLinks.map((item) => (
                <button key={item.href} type="button" role="option" aria-selected={false} onClick={() => openPage(item.href)} className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-[12px] font-semibold text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
                  {item.label}
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              ))}
              {normalizedQuery.length > 1 && (
                <button type="button" onClick={runGlobalSearch} className="mt-1 flex w-full items-center gap-2 border-t border-slate-100 px-4 py-3 text-left text-[12px] font-bold text-blue-700 hover:bg-blue-50">
                  <Search className="h-3.5 w-3.5" /> Search all intelligence for “{searchQuery.trim()}”
                </button>
              )}
              {normalizedQuery && matchingCompetitors.length === 0 && matchingLinks.length === 0 && normalizedQuery.length <= 1 && (
                <p className="px-4 py-3 text-[11px] text-slate-500">Type at least two characters to search all intelligence, or press Enter.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 ml-4">
        {/* Company Context */}
        <button type="button" title="Open workspace team and membership" onClick={() => router.push("/team")} className="hidden lg:flex items-center gap-3 px-3 py-1.5 rounded-lg border border-gray-100 hover:border-blue-200 hover:shadow-sm hover:bg-blue-50/30 bg-white transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
          <div className="w-7 h-7 rounded bg-[var(--color-brand-primary)]/10 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-[var(--color-brand-primary)]" />
          </div>
          <div className="flex flex-col pr-1">
            <span className="text-[13px] font-extrabold text-gray-900 leading-none mb-1">
              {serverUser?.member?.organizationId ? "My Organization" : "RivalMap"}
            </span>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide leading-none">
              Workspace · Manage team
            </span>
          </div>
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-300" />
        </button>

        <div className="h-6 w-px bg-gray-200 hidden sm:block mx-1"></div>

        <WorkspaceThemeSwitcher />
        <NotificationBell />
        <div className="relative hidden sm:block">
          <button type="button" onClick={() => setHelpOpen((open) => !open)} aria-label="Open help and navigation menu" aria-expanded={helpOpen} className="p-2 rounded-full text-gray-400 hover:text-gray-900 hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300">
            <HelpCircle className="w-5 h-5" />
          </button>
          {helpOpen && (
            <div className="absolute right-0 top-11 z-[100] w-64 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-xl">
              <div className="border-b border-slate-100 px-4 pb-2 pt-1">
                <p className="text-[12px] font-extrabold text-slate-900">RivalMap quick guide</p>
                <p className="mt-0.5 text-[10px] leading-4 text-slate-500">Jump straight to a research workspace.</p>
              </div>
              {QUICK_LINKS.map((item) => (
                <button key={item.href} type="button" onClick={() => { setHelpOpen(false); router.push(item.href); }} className="flex w-full items-center justify-between px-4 py-2 text-left text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                  {item.label}<ArrowUpRight className="h-3 w-3 text-slate-400" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* User avatar + sign out */}
        <div className="relative group ml-1" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setProfileOpen(false); }}>
          <button
            id="topbar-user"
            type="button"
            title={displayName}
            aria-label="Open account menu"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen((open) => !open)}
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-[var(--color-brand-primary)] to-[var(--color-brand-secondary)] text-white flex items-center justify-center font-bold text-sm ring-2 ring-transparent hover:ring-[var(--color-brand-primary)]/30 transition-all shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-300"
          >
            {initials}
          </button>
          {/* Hover dropdown */}
          <div className={cn(
            "absolute right-0 top-10 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50 transition-all duration-150",
            profileOpen
              ? "opacity-100 pointer-events-auto translate-y-0"
              : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto translate-y-1 group-hover:translate-y-0"
          )}>
            <div className="px-3 py-2 border-b border-gray-50">
              <p className="text-xs font-bold text-gray-900 truncate">{displayName}</p>
              <p className="text-[11px] text-gray-400 capitalize truncate">
                {serverUser?.member?.role ?? "no workspace"}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 font-medium transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
