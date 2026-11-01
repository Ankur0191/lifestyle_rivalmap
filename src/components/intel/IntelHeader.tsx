"use client";

import { useState, useRef, useEffect } from "react";
import { ArrowUpRight, Search, Save, Download, TrendingUp, Users, Layers, X } from "lucide-react";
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
    { value: activeSignals, label: "Active Signals", sublabel: loading ? "loading intelligence" : "matching items", color: "#A05AFF", bg: "from-[#A05AFF]/10 to-[#A05AFF]/5", border: "border-[#A05AFF]/15", icon: TrendingUp },
    { value: competitorsCt, label: "Competitors", sublabel: "actively tracked", color: "#1BCFB4", bg: "from-[#1BCFB4]/10 to-[#1BCFB4]/5", border: "border-[#1BCFB4]/15", icon: Users },
    { value: keyThemes, label: "Key Themes", sublabel: "signal categories", color: "#4BCBEB", bg: "from-[#4BCBEB]/10 to-[#4BCBEB]/5", border: "border-[#4BCBEB]/15", icon: Layers },
  ];

  return (
    <div className="shrink-0 border-b border-slate-200/80 bg-white">
      {/* Hero: clear editorial hierarchy on the left, a contained market network on the right. */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <section className="flex min-w-0 flex-col justify-between gap-5 px-5 py-6 sm:px-7 xl:px-9 xl:py-7">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 self-start rounded-full border border-violet-100 bg-violet-50/70 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.15em] text-violet-700">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-40" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-500" />
              </span>
              Aspire Lifestyles <span className="text-violet-300">/</span> Global monitoring
            </span>

            <div className="max-w-[560px]">
              <h1 className="font-display text-[36px] font-extrabold leading-[1.02] tracking-[-0.045em] text-slate-950 sm:text-[40px] xl:text-[42px]">
                {title}
              </h1>
              <p className="mt-3 max-w-[470px] text-[13px] font-medium leading-[1.7] text-slate-500">
                {subtitle}
              </p>
            </div>

            {/* Actions have their own row so they never compete with the heading. */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative" ref={searchRef}>
                <button
                  type="button"
                  onClick={() => setSearchOpen((value) => !value)}
                  aria-expanded={searchOpen}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-xl border px-3 text-[11px] font-bold transition-all",
                    searchOpen
                      ? "border-violet-200 bg-violet-50 text-violet-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50/50 hover:text-violet-700"
                  )}
                >
                  <Search className="h-3.5 w-3.5" />
                  Search signals
                </button>

                {searchOpen && (
                  <div className="absolute left-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-40px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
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
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savedViewMessage.startsWith("View saved") ? "Saved view" : "Save view"}
              </button>

              {hasSavedView && (
                <button
                  type="button"
                  onClick={loadSavedView}
                  title="Restore the last saved date range and dashboard filters"
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-violet-100 bg-violet-50/60 px-3 text-[11px] font-bold text-violet-700 transition hover:bg-violet-100"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Load view
                </button>
              )}

              <button
                type="button"
                onClick={handleExport}
                className="inline-flex h-9 items-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-3.5 text-[11px] font-extrabold text-white shadow-sm shadow-violet-200/60 transition hover:-translate-y-0.5 hover:opacity-95"
              >
                <Download className="h-3.5 w-3.5" />
                Export data
              </button>
            </div>
          </div>

          {/* Metrics sit on a shared baseline and have enough width to breathe. */}
          <div className="grid grid-cols-3 gap-2.5">
            {heroMetrics.map((metric) => {
              const Icon = metric.icon;
              const metricKey = metric.label === "Active Signals" ? "signals" : metric.label === "Competitors" ? "competitors" : "themes";
              return (
                <button
                  type="button"
                  key={metric.label}
                  onClick={() => onMetricClick?.(metricKey)}
                  aria-label={"Open " + metric.label + " details"}
                  className={cn(
                    "group relative flex min-h-[92px] min-w-0 flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br p-3.5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.035)] transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400",
                    metric.bg,
                    metric.border
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <Icon className="h-4 w-4 shrink-0" style={{ color: metric.color }} strokeWidth={2.5} />
                    <ArrowUpRight className="h-3 w-3 shrink-0 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-2 block font-display text-[25px] font-extrabold leading-none tracking-[-0.045em] tabular-nums" style={{ color: metric.color }}>
                    {metric.value}
                  </span>
                  <span className="mt-1 block truncate text-[10px] font-extrabold leading-tight text-slate-800">{metric.label}</span>
                  <span className="mt-0.5 hidden truncate text-[9px] font-medium leading-tight text-slate-400 sm:block">{metric.sublabel}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="relative min-h-[340px] overflow-hidden border-t border-slate-100 bg-[radial-gradient(ellipse_at_38%_48%,rgba(160,90,255,0.065),transparent_54%),linear-gradient(135deg,#fbfcff_0%,#ffffff_75%)] xl:min-h-[380px] xl:border-l xl:border-t-0">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.035]"
            style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #64748b 0.8px, transparent 0)", backgroundSize: "24px 24px" }}
          />
          <div className="pointer-events-none absolute left-5 top-4 z-10 flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-2.5 py-1.5 shadow-sm backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-[8px] font-extrabold uppercase tracking-[0.16em] text-slate-500">Live market network</span>
          </div>
          <CompetitivePulse
            timeFilter={currentFilter}
            intelligence={intelligence}
            competitors={competitors}
            onSelectCompetitor={onSelectCompetitor}
            onSelectSignal={onSelectSignal}
          />
        </section>
      </div>

      {/* ── Time filter bar ── */}
      <div className="px-4 lg:px-8 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/50">
        <div className="inline-flex items-center p-0.5 bg-white rounded-lg border border-gray-200 shrink-0 shadow-sm">
          {TIME_FILTERS.map((filter) => {
            const isActive = currentFilter === filter;
            return (
              <button
                key={filter}
                onClick={() => setFilter(filter)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-[12px] font-bold transition-all whitespace-nowrap",
                  isActive ? "bg-[var(--color-brand-primary)] text-white shadow-sm" : "text-gray-500 hover:text-gray-800"
                )}
              >
                {filter}
              </button>
            );
          })}
        </div>

        {(onCollapseAll || onExpandAll) && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={onCollapseAll} className="px-2.5 py-1.5 text-[11px] font-semibold text-gray-500 hover:text-gray-800 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
              Collapse All
            </button>
            <button onClick={onExpandAll} className="px-2.5 py-1.5 text-[11px] font-semibold text-gray-500 hover:text-gray-800 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
              Expand All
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
