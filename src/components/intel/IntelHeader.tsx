"use client";

import { useState, useRef, useEffect } from "react";
import { Activity, ArrowUpRight, Search, Save, Download, TrendingUp, Users, Layers, X, Radar } from "lucide-react";
import { cn } from "@/lib/utils";
import { TIME_FILTERS } from "@/lib/constants";
import dynamic from "next/dynamic";
import type { FilterState, IntelligenceSignal } from "@/lib/types";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import type { PulseCompetitor } from "./CompetitivePulse";
import { normalizeThemeName } from "@/lib/intelligence/normalization";

const CompetitivePulse = dynamic(
  () => import("@/components/intel/CompetitivePulse"),
  { ssr: false }
);

const DEFAULT_HEADER_COMPETITORS: PulseCompetitor[] = MOCK_COMPETITORS.map((competitor) => ({
  id: competitor.id,
  slug: competitor.slug,
  name: competitor.name,
  domain: competitor.domain ?? null,
  logoUrl: (competitor as typeof competitor & { logoUrl?: string; logo_url?: string }).logoUrl ??
    (competitor as typeof competitor & { logo_url?: string }).logo_url ?? null,
  isPrimary: Boolean(competitor.isPrimary),
  isTracked: Boolean(competitor.isTracked),
}));

export default function IntelHeader({
  onCollapseAll,
  onExpandAll,
  timeFilter,
  setTimeFilter,
  title = "Executive Intelligence",
  subtitle = "A global view of competitive moves, service-line shifts and emerging opportunities across concierge, loyalty and premium lifestyle services.",
  intelligence = MOCK_INTELLIGENCE,
  competitors = DEFAULT_HEADER_COMPETITORS,
  trackedCompetitorCount,
  loading = false,
  customStartDate = "",
  customEndDate = "",
  onCustomStartDateChange,
  onCustomEndDateChange,
  onMetricClick,
  onSelectCompetitor,
  onSelectSignal,
  filters,
  onRestoreFilters,
}: {
  onCollapseAll?: () => void;
  onExpandAll?: () => void;
  timeFilter?: string;
  setTimeFilter?: (t: string) => void;
  title?: string;
  subtitle?: string;
  intelligence?: IntelligenceSignal[];
  competitors?: PulseCompetitor[];
  trackedCompetitorCount?: number;
  loading?: boolean;
  customStartDate?: string;
  customEndDate?: string;
  onCustomStartDateChange?: (value: string) => void;
  onCustomEndDateChange?: (value: string) => void;
  onMetricClick?: (metric: "signals" | "competitors" | "themes") => void;
  onSelectCompetitor?: (name: string, signalType?: string) => void;
  onSelectSignal?: (type: string) => void;
  filters?: FilterState;
  onRestoreFilters?: (filters: FilterState) => void;
}) {
  const [activeTimeFilter, setActiveTimeFilter] = useState(timeFilter || "Last 90 Days");
  const currentFilter = timeFilter || activeTimeFilter;
  const setFilter = setTimeFilter || setActiveTimeFilter;
  const [savedViewMessage, setSavedViewMessage] = useState("");
  const [hasSavedView, setHasSavedView] = useState(false);

  useEffect(() => {
    try {
      setHasSavedView(Boolean(localStorage.getItem("rivalmap.intel.savedView")));
    } catch {
      setHasSavedView(false);
    }
  }, []);

  const loadSavedView = () => {
    try {
      const raw = localStorage.getItem("rivalmap.intel.savedView");
      if (!raw) {
        setHasSavedView(false);
        setSavedViewMessage("No saved view found in this browser");
        return;
      }
      const saved = JSON.parse(raw) as {
        timeFilter?: string;
        customStartDate?: string;
        customEndDate?: string;
        filters?: FilterState;
      };
      if (saved.timeFilter) setFilter(saved.timeFilter);
      onCustomStartDateChange?.(saved.customStartDate ?? "");
      onCustomEndDateChange?.(saved.customEndDate ?? "");
      if (saved.filters) onRestoreFilters?.(saved.filters);
      setSavedViewMessage("Saved view loaded in this browser");
    } catch {
      setSavedViewMessage("Could not load the saved view");
    }
  };

  // Search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close search on outside click
  useEffect(() => {
    if (!searchOpen) return;
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) setTimeout(() => inputRef.current?.focus(), 50);
  }, [searchOpen]);

  // All hero metrics, search, export, and the visualization share the same
  // normalized dataset as the dashboard below.
  const searchResults = searchQuery.trim().length > 1
    ? intelligence.filter((signal) =>
        [signal.title, signal.company.name, signal.type, signal.category, signal.summary]
          .some((value) => String(value ?? "").toLowerCase().includes(searchQuery.toLowerCase()))
      ).slice(0, 5)
    : [];

  const activeSignals = intelligence.length;
  const competitorsCt = trackedCompetitorCount ?? competitors.filter((competitor) => !competitor.isPrimary && competitor.isTracked).length;
  const keyThemes = new Set(intelligence.map((signal) => normalizeThemeName(signal.category, signal.type))).size;
  const titleWords = title.trim().split(/\s+/);
  const titleAccent = titleWords.length > 1 ? titleWords.pop() ?? title : "";
  const titleLead = titleWords.join(" ");

  // Export handler
  const handleExport = () => {
    const rows = [
      ["Date", "Company", "Type", "Title"],
      ...intelligence.map(s => [s.date, s.company.name, s.type, s.title]),
    ];
    const csv = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rivalmap-intel-${currentFilter.replace(/\s+/g, "-").toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const heroMetrics = [
    {
      value: activeSignals,
      label: "Live Signals",
      sublabel: loading ? "Refreshing field" : "In selected window",
      color: "var(--accent)",
      icon: TrendingUp,
      key: "signals" as const,
    },
    {
      value: competitorsCt,
      label: "Tracked Providers",
      sublabel: "Monitored entities",
      color: "var(--accent-secondary)",
      icon: Users,
      key: "competitors" as const,
    },
    {
      value: keyThemes,
      label: "Signal Themes",
      sublabel: "Distinct categories",
      color: "#D3A45F",
      icon: Layers,
      key: "themes" as const,
    },
  ];

  return (
    <div className="shrink-0 border-b border-slate-200/80 bg-white">
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,0.91fr)_minmax(0,1.09fr)]">
        {/* Editorial command panel */}
        <section className="relative flex min-w-0 flex-col justify-between gap-7 overflow-visible bg-[linear-gradient(145deg,#ffffff_0%,#fbfaff_58%,#f7f9ff_100%)] px-5 py-6 sm:px-7 xl:px-9 xl:py-8">
          <div className="pointer-events-none absolute bottom-0 left-0 top-0 w-[3px] bg-gradient-to-b from-violet-500 via-[var(--accent)] to-teal-400" />
          <div className="pointer-events-none absolute right-0 top-0 h-44 w-44 rounded-full bg-violet-100/40 blur-3xl" />

          <div className="relative space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/85 px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.17em] text-violet-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-40" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-500" />
                </span>
                Rivalmap <span className="text-slate-300">/</span> Intelligence field
              </span>
              <span className="hidden items-center gap-1.5 font-mono text-[8px] font-bold uppercase tracking-[0.15em] text-slate-400 sm:inline-flex">
                <Radar className="h-3.5 w-3.5 text-[var(--accent)]" />
                Field 01 · Aspire Lifestyles
              </span>
            </div>

            <div className="max-w-[570px]">
              <h1 className="font-display text-[38px] font-extrabold leading-[0.98] tracking-[-0.055em] text-[#12172B] sm:text-[46px] xl:text-[50px]">
                {titleLead || title}
                {titleAccent && (
                  <span className="mt-1 block bg-gradient-to-r from-[var(--accent-strong)] via-violet-600 to-[#18A995] bg-clip-text text-transparent">
                    {titleAccent}<span className="text-[var(--accent)]">.</span>
                  </span>
                )}
              </h1>
              <p className="mt-4 max-w-[470px] text-[13px] font-medium leading-[1.75] text-slate-500 sm:text-[14px]">
                {subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative" ref={searchRef}>
                <button
                  type="button"
                  onClick={() => setSearchOpen((value) => !value)}
                  aria-expanded={searchOpen}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-xl border px-3.5 text-[10px] font-extrabold tracking-wide transition-all",
                    searchOpen
                      ? "border-violet-200 bg-violet-50 text-violet-700"
                      : "border-[#202744] bg-[#202744] text-white shadow-sm shadow-slate-300/40 hover:-translate-y-0.5 hover:bg-[#2A3458]"
                  )}
                >
                  <Search className="h-3.5 w-3.5" />
                  Search intelligence
                </button>

                {searchOpen && (
                  <div className="absolute left-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-40px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                    <div className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-3">
                      <Search className="h-4 w-4 shrink-0 text-slate-400" />
                      <input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder="Search signals, providers, themes…"
                        className="min-w-0 flex-1 text-[12px] font-medium text-slate-800 outline-none placeholder:text-slate-400"
                      />
                      {searchQuery && (
                        <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search">
                          <X className="h-3.5 w-3.5 text-slate-400 hover:text-slate-700" />
                        </button>
                      )}
                    </div>
                    {searchResults.length > 0 ? (
                      <div className="divide-y divide-slate-50">
                        {searchResults.map((result) => (
                          <button
                            type="button"
                            key={result.id}
                            onClick={() => {
                              onSelectCompetitor?.(result.company.name, result.type);
                              setSearchOpen(false);
                              setSearchQuery("");
                            }}
                            className="w-full px-4 py-3 text-left transition-colors hover:bg-slate-50"
                          >
                            <div className="mb-1 flex items-center gap-2">
                              <span className="rounded-md bg-violet-50 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-violet-700">{result.type}</span>
                              <span className="text-[10px] font-semibold text-slate-500">{result.company.name}</span>
                            </div>
                            <p className="line-clamp-1 text-[11px] font-bold text-slate-800">{result.title}</p>
                          </button>
                        ))}
                      </div>
                    ) : searchQuery.length > 1 ? (
                      <div className="px-4 py-6 text-center text-[11px] font-medium text-slate-400">No matching signals found</div>
                    ) : (
                      <div className="px-4 py-4 text-[11px] font-medium text-slate-400">Start typing to search the active intelligence set.</div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem("rivalmap.intel.savedView", JSON.stringify({
                      timeFilter: currentFilter,
                      customStartDate,
                      customEndDate,
                      filters,
                      savedAt: new Date().toISOString(),
                    }));
                    setHasSavedView(true);
                    setSavedViewMessage("View saved in this browser");
                  } catch {
                    setSavedViewMessage("This browser blocked local storage");
                  }
                }}
                title={savedViewMessage || "Save this date-range view on this browser"}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-3 text-[10px] font-extrabold tracking-wide text-slate-600 transition hover:border-violet-200 hover:bg-violet-50/70"
              >
                <Save className="h-3.5 w-3.5" />
                {savedViewMessage.startsWith("View saved") ? "Saved" : "Save view"}
              </button>

              {hasSavedView && (
                <button
                  type="button"
                  onClick={loadSavedView}
                  title="Restore the last saved date range and dashboard filters"
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-violet-100 bg-violet-50/70 px-3 text-[10px] font-extrabold tracking-wide text-violet-700 transition hover:bg-violet-100"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Load view
                </button>
              )}

              <button
                type="button"
                onClick={handleExport}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-3.5 text-[10px] font-extrabold tracking-wide text-[var(--accent-strong)] transition hover:-translate-y-0.5 hover:border-[var(--accent)]/40"
              >
                <Download className="h-3.5 w-3.5" />
                Export data
              </button>
            </div>
          </div>

          {/* One connected instrument rail, not three separate dashboard cards. */}
          <div className="relative grid grid-cols-3 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/90 shadow-[0_8px_30px_rgba(22,31,58,0.045)] backdrop-blur">
            {heroMetrics.map((metric, index) => {
              const Icon = metric.icon;
              return (
                <button
                  type="button"
                  key={metric.label}
                  onClick={() => onMetricClick?.(metric.key)}
                  aria-label={"Open " + metric.label + " details"}
                  className={cn(
                    "group relative flex min-w-0 flex-col items-start px-3 py-3.5 text-left transition-colors hover:bg-slate-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400 sm:px-4",
                    index > 0 && "border-l border-slate-100"
                  )}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-slate-400">
                      0{index + 1} <span className="text-slate-200">/</span> {metric.label}
                    </span>
                    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: metric.color }} strokeWidth={2.3} />
                  </span>
                  <span className="mt-3 font-display text-[29px] font-extrabold leading-none tracking-[-0.055em] text-[#17203B] tabular-nums sm:text-[32px]">
                    {metric.value}
                  </span>
                  <span className="mt-1.5 truncate text-[9px] font-semibold text-slate-400">{metric.sublabel}</span>
                  <span className="absolute bottom-0 left-3 right-3 h-[2px] origin-left scale-x-0 bg-[var(--accent)] transition-transform duration-300 group-hover:scale-x-100 sm:left-4 sm:right-4" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Signature Rivalmap Signal Atlas */}
        <section className="relative min-h-[370px] overflow-hidden border-t border-[#252D4D] bg-[#0C142D] text-white xl:min-h-[420px] xl:border-l xl:border-t-0">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              backgroundImage: "linear-gradient(rgba(161,176,220,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(161,176,220,0.06) 1px, transparent 1px)",
              backgroundSize: "34px 34px",
              maskImage: "linear-gradient(135deg, black, transparent 85%)",
            }}
          />
          <div className="pointer-events-none absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-violet-600/15 blur-[90px]" />
          <div className="pointer-events-none absolute right-16 top-0 h-64 w-64 rounded-full bg-teal-400/10 blur-[90px]" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-52 w-52 rounded-full bg-indigo-500/10 blur-[80px]" />

          <div className="pointer-events-none absolute left-5 top-4 z-20 flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.07] text-violet-200">
              <Radar className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="text-[8px] font-black uppercase tracking-[0.19em] text-white/85">Signal atlas</p>
              <p className="mt-0.5 font-mono text-[7px] uppercase tracking-[0.13em] text-white/35">Competitive field mapping</p>
            </div>
          </div>

          <div className="pointer-events-none absolute right-5 top-5 z-20 flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/[0.07] px-2.5 py-1.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-40" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
            </span>
            <span className="font-mono text-[7px] font-bold uppercase tracking-[0.13em] text-emerald-200">Live field</span>
          </div>

          <CompetitivePulse
            timeFilter={currentFilter}
            intelligence={intelligence}
            competitors={competitors}
            onSelectCompetitor={onSelectCompetitor}
            onSelectSignal={onSelectSignal}
          />

          <div className="pointer-events-none absolute bottom-3 left-5 z-20 hidden items-center gap-2 font-mono text-[7px] font-bold uppercase tracking-[0.15em] text-white/30 sm:flex">
            <span>RM / 01</span>
            <span className="h-px w-6 bg-white/20" />
            <span>Network intelligence</span>
          </div>
        </section>
      </div>
      {/* Intelligence time window */}
      <div className="flex flex-col items-start justify-between gap-2 border-t border-slate-200 bg-[#F7F8FC] px-4 py-2.5 sm:flex-row sm:items-center lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-[8px] font-black uppercase tracking-[0.16em] text-slate-400">Intelligence window</span>
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            {TIME_FILTERS.map((filter) => {
              const isActive = currentFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setFilter(filter)}
                  aria-pressed={isActive}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-[10px] font-extrabold transition-all",
                    isActive
                      ? "bg-[#202744] text-white shadow-sm"
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  )}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>
        {(onCollapseAll || onExpandAll) && (
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={onCollapseAll} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9px] font-bold text-slate-500 transition hover:border-slate-300 hover:text-slate-800">
              Collapse all
            </button>
            <button type="button" onClick={onExpandAll} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9px] font-bold text-slate-500 transition hover:border-slate-300 hover:text-slate-800">
              Expand all
            </button>
          </div>
        )}
      </div>
      {currentFilter === "Custom" && (
        <div className="flex flex-wrap items-end gap-3 border-t border-gray-100 bg-white px-4 lg:px-8 py-3">
          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            From
            <input
              type="date"
              value={customStartDate}
              max={customEndDate || undefined}
              onChange={(event) => onCustomStartDateChange?.(event.target.value)}
              className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-[12px] font-semibold normal-case tracking-normal text-gray-700 outline-none focus:border-[#A05AFF]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            To
            <input
              type="date"
              value={customEndDate}
              min={customStartDate || undefined}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(event) => onCustomEndDateChange?.(event.target.value)}
              className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-[12px] font-semibold normal-case tracking-normal text-gray-700 outline-none focus:border-[#A05AFF]"
            />
          </label>
          <span className="pb-2 text-[11px] text-gray-400">Select either date or both. Clear both to show all available history.</span>
        </div>
      )}
    </div>
  );
}
