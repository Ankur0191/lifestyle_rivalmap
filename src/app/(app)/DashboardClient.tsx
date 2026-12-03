"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import IntelHeader from "@/components/intel/IntelHeader";
import CommandCentreDashboard from "@/components/intel/CommandCentreDashboard";
import WhatChanged from "@/components/intel/WhatChanged";
import ExecutiveBrief from "@/components/intel/ExecutiveBrief";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import CompetitiveLandscape from "@/components/intel/CompetitiveLandscape";
import BusinessServiceMix from "@/components/intel/BusinessServiceMix";
import CompetitiveExpansion from "@/components/intel/CompetitiveExpansion";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import { FilterState, IntelligenceSignal } from "@/lib/types";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import { refreshDashboardData } from "./actions";
import { fetchBusinessServiceMix } from "./service-mix/actions";
import type { ServiceMixCompany, ServiceMixEntry } from "@/data/serviceMix";
import type { CompetitorRow, DevelopmentRow } from "@/lib/supabase/types";
import type { PillarCountMap } from "@/lib/intelligence/ticPillars";
import { isDigitalTechnologyDevelopment } from "@/lib/intelligence/visibility";
import {
  inferSignalFunction,
  isWithinTimeFilter,
  matchesNormalizedOption,
  normalizeSearchText,
  normalizeSignalType,
  normalizeThemeName,
  parseSignalDate,
} from "@/lib/intelligence/normalization";

type DashboardCompetitor = {
  id: string;
  slug: string;
  name: string;
  domain?: string | null;
  logoUrl?: string | null;
  description?: string | null;
  revenue?: string | null;
  employees?: string | null;
  growth?: string | null;
  coreBusiness?: string[];
  keyMarkets?: string[];
  isPrimary: boolean;
  isTracked: boolean;
};

function toDashboardCompetitor(row: Partial<CompetitorRow> & { id: string; slug: string; name: string }): DashboardCompetitor {
  const extended = row as Partial<CompetitorRow> & { logo_url?: string | null; logoUrl?: string | null };
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    domain: row.domain ?? null,
    logoUrl: extended.logo_url ?? extended.logoUrl ?? null,
    description: row.description ?? null,
    revenue: row.revenue ?? null,
    employees: row.employees ?? null,
    growth: row.growth ?? null,
    coreBusiness: row.core_business ?? [],
    keyMarkets: row.key_markets ?? [],
    isPrimary: Boolean(row.is_primary),
    isTracked: Boolean(row.is_tracked),
  };
}

const FALLBACK_COMPETITORS: DashboardCompetitor[] = MOCK_COMPETITORS.map((competitor) => ({
  id: competitor.id,
  slug: competitor.slug,
  name: competitor.name,
  domain: competitor.domain ?? null,
  logoUrl: (competitor as typeof competitor & { logoUrl?: string; logo_url?: string }).logoUrl ??
    (competitor as typeof competitor & { logo_url?: string }).logo_url ?? null,
  description: competitor.description ?? null,
  revenue: competitor.revenue ?? null,
  employees: competitor.employees ?? null,
  growth: competitor.growth ?? null,
  coreBusiness: competitor.coreBusiness ?? [],
  keyMarkets: competitor.keyMarkets ?? [],
  isPrimary: Boolean(competitor.isPrimary),
  isTracked: Boolean(competitor.isTracked),
}));


function trackedCompetitorSeed(rows: DashboardInitialData["competitors"]): (DashboardCompetitor & { externalId?: string })[] {
  return rows.map((row) => ({
    ...toDashboardCompetitor(row),
    externalId: row.external_id ?? undefined,
  }));
}

function slugifyCompany(value: string) {
  return normalizeSearchText(value).replace(/\s+/g, "-") || "unknown-company";
}

function detailsString(details: DevelopmentRow["details"], keys: string[]): string | undefined {
  if (!details || typeof details !== "object" || Array.isArray(details)) return undefined;
  const record = details as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function signalFromDevelopment(
  development: DevelopmentRow,
  competitors: DashboardCompetitor[],
): IntelligenceSignal {
  const companyName = development.company_name || "Unknown competitor";
  const matched = competitors.find((competitor) =>
    (development.company_id && competitor.id === development.company_id) ||
    (development.company_id && (competitor as DashboardCompetitor & { externalId?: string }).externalId === development.company_id) ||
    normalizeSearchText(competitor.name) === normalizeSearchText(companyName)
  ) ?? MOCK_COMPETITORS.find((competitor) => normalizeSearchText(competitor.name) === normalizeSearchText(companyName));

  const rawType = development.event_type || development.category;
  // Prefer a valid source-published date, but fall back to ingestion time when
  // the source sends an empty or malformed published_at value.
  const signalDate = parseSignalDate(development.published_at) ?? parseSignalDate(development.created_at);
  const signal: IntelligenceSignal = {
    id: development.id,
    company: {
      name: matched?.name ?? companyName,
      slug: matched?.slug ?? ("slug" in (matched ?? {}) ? (matched as { slug: string }).slug : slugifyCompany(companyName)),
    },
    pillar: detailsString(development.details, ["pillar_code", "pillar_name"]) || development.category || normalizeSignalType(rawType),
    type: normalizeSignalType(rawType, development.category),
    category: normalizeThemeName(development.category, rawType),
    title: development.title,
    summary: development.summary || "",
    whyItMatters: development.why_it_matters || undefined,
    date: signalDate?.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }) ?? "",
    detectedAt: development.created_at || undefined,
    geography: development.geography || undefined,
    businessLine: development.business_line || undefined,
    function: detailsString(development.details, ["function", "function_area", "business_function", "department"]),
    source: {
      name: development.source_title || development.source_type || "Source not specified",
      url: development.source_url || undefined,
      publishedAt: development.published_at || undefined,
    },
  };
  signal.function = inferSignalFunction(signal);
  return signal;
}

/**
 * Digital Technology is intentionally siloed inside its own pillar.
 * Only inspect explicit classification fields, never the article headline/body:
 * a commercial or service development may legitimately mention technology.
 */
function isDigitalTechnologySignal(signal: IntelligenceSignal): boolean {
  const classifications = [signal.type, signal.category, signal.pillar]
    .map((value) => normalizeSearchText(value));
  const technologyChangeTitle = /^technology (added|removed|version changed|changed|detected|updated)\\b/.test(
    normalizeSearchText(signal.title),
  );
  return technologyChangeTitle || classifications.some((value) =>
    value === "technology" ||
    value === "digital technology" ||
    value === "technology intelligence" ||
    value === "digital technology intelligence"
  );
}


type DashboardInitialData = {
  competitors: Array<Partial<CompetitorRow> & { id: string; slug: string; name: string }>;
  developments: DevelopmentRow[];
  pillarCounts: PillarCountMap;
  fetchedAt: string | null;
  queryTimings: {
    clientInitMs: number;
    competitorQueryMs: number;
    developmentsQueryMs: number;
    totalQueryMs: number;
  };
};

type DashboardClientProps = {
  initialData: DashboardInitialData;
  initialLoadError?: string | null;
  demoMode?: boolean;
  serverPerformance: {
    serverRenderMs: number;
    serializationMs: number;
    payloadBytes: number;
  };
};

function InitialDashboardState({
  loading,
  error,
  onRetry,
}: {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="min-h-full bg-[var(--background)] px-3 py-4 sm:px-4 lg:px-5">
      <div className="mx-auto max-w-[1760px] space-y-4">
        <div className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]">
          <div className="h-3 w-36 animate-pulse rounded bg-slate-200" />
          <div className="mt-4 h-8 w-80 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-3 w-56 max-w-full animate-pulse rounded bg-slate-100" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="h-3 w-24 rounded bg-slate-200" />
              <div className="mt-5 h-7 w-14 rounded bg-slate-200" />
              <div className="mt-3 h-2 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
        {error && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>{loading ? error : error}</span>
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Loading…" : "Retry"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function IntelDashboardClient({
  initialData,
  initialLoadError = null,
  demoMode = false,
  serverPerformance,
}: DashboardClientProps) {
  const [filters, setFilters] = useState<FilterState>({
    competitor: [],
    signal: [],
    geography: [],
    businessLine: [],
    function: [],
    time: "Last 7 Days",
  });
  // Default to when RivalMap discovered the signal so newly ingested records are visible;
  // users can switch to source event date to analyze when the underlying event happened.
  const [dateBasis, setDateBasis] = useState<"detected" | "event">("detected");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [dashboardMode, setDashboardMode] = useState<"command-centre" | "explorer">("command-centre");

  const [sectionVisibility, setSectionVisibility] = useState({
    brief: true,
    feed: true,
    landscape: true,
    mix: true,
    expansion: true,
  });

  const initialCompetitors = useMemo(
    () => trackedCompetitorSeed(initialData.competitors),
    [initialData.competitors],
  );
  const initialSignals = useMemo(
    () => initialData.developments
      .filter((development) => !isDigitalTechnologyDevelopment(development))
      .map((development) => signalFromDevelopment(development, initialCompetitors)),
    [initialData.developments, initialCompetitors],
  );

  const [trackedCompetitors, setTrackedCompetitors] = useState<DashboardCompetitor[]>(
    () => initialCompetitors.length > 0 ? initialCompetitors : demoMode ? FALLBACK_COMPETITORS : [],
  );
  const [allSignals, setAllSignals] = useState<IntelligenceSignal[]>(
    () => initialSignals.length > 0
      ? initialSignals
      : demoMode
        ? MOCK_INTELLIGENCE.filter((signal) => !isDigitalTechnologySignal(signal))
        : [],
  );
  const [hasInitialData, setHasInitialData] = useState(!initialLoadError);
  const [loading, setLoading] = useState(Boolean(initialLoadError));
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(initialData.fetchedAt);
  const [pillarCounts, setPillarCounts] = useState<PillarCountMap>(initialData.pillarCounts);
  const [refreshError, setRefreshError] = useState<string | null>(initialLoadError);
  const [serviceMixCompanies, setServiceMixCompanies] = useState<ServiceMixCompany[]>([]);
  const [serviceMixEntries, setServiceMixEntries] = useState<ServiceMixEntry[]>([]);
  const [serviceMixCheckedAt, setServiceMixCheckedAt] = useState<string | null>(null);
  const [serviceMixLoading, setServiceMixLoading] = useState(true);
  const [serviceMixError, setServiceMixError] = useState<string | null>(null);
  const activeRef = useRef(false);
  const inFlightRef = useRef(false);
  const lastAttemptAtRef = useRef(0);
  const initialLoadCheckedRef = useRef(false);

  const loadData = useCallback(async () => {
    if (demoMode || !activeRef.current || inFlightRef.current) return;
    inFlightRef.current = true;
    lastAttemptAtRef.current = Date.now();
    setLoading(true);

    try {
      const result = await refreshDashboardData();
      if (!activeRef.current) return;

      const dashboardCompetitors = result.competitors.map((row) => ({
        ...toDashboardCompetitor(row),
        externalId: row.external_id ?? undefined,
      }));
      setTrackedCompetitors(dashboardCompetitors);
      setAllSignals(result.developments
        .filter((development) => !isDigitalTechnologyDevelopment(development))
        .map((development) => signalFromDevelopment(
          development,
          dashboardCompetitors.length > 0 ? dashboardCompetitors : FALLBACK_COMPETITORS
        )));
      setPillarCounts(result.pillarCounts);
      setLastRefreshedAt(result.fetchedAt);
      setHasInitialData(true);
      setRefreshError(null);

      console.info("[RivalMapPerf] dashboard-refresh", JSON.stringify({
        queryTimings: result.queryTimings,
        fetchedAt: result.fetchedAt,
      }));
    } catch (err) {
      console.error("Failed to refresh intelligence for Intel page; keeping the last available data.", err);
      if (activeRef.current) {
        setRefreshError(hasInitialData
          ? "Latest refresh failed. Showing the last available signal data."
          : "Initial intelligence load failed. Retry to load the dashboard.");
      }
    } finally {
      inFlightRef.current = false;
      if (activeRef.current) setLoading(false);
    }
  }, [demoMode, hasInitialData]);

  useEffect(() => {
    activeRef.current = true;

    if (!demoMode) {
      const cachedAt = initialData.fetchedAt ? new Date(initialData.fetchedAt).getTime() : 0;
      const cachedDataIsStale = !cachedAt || Date.now() - cachedAt > 45_000;
      if (!initialLoadCheckedRef.current && (!hasInitialData || cachedDataIsStale)) {
        initialLoadCheckedRef.current = true;
        void loadData();
      }

      // Keep the existing 60-second background refresh and focus/visibility refresh.
      const refreshTimer = window.setInterval(() => void loadData(), 60_000);
      const refreshWhenVisible = () => {
        if (document.visibilityState === "visible" && Date.now() - lastAttemptAtRef.current >= 15_000) {
          void loadData();
        }
      };
      window.addEventListener("focus", refreshWhenVisible);
      document.addEventListener("visibilitychange", refreshWhenVisible);

      return () => {
        activeRef.current = false;
        window.clearInterval(refreshTimer);
        window.removeEventListener("focus", refreshWhenVisible);
        document.removeEventListener("visibilitychange", refreshWhenVisible);
      };
    }

    return () => {
      activeRef.current = false;
    };
  }, [demoMode, hasInitialData, initialData.fetchedAt, loadData]);

  useEffect(() => {
    const navigationEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const totalDashboardReadyMs = Math.round(
      performance.now() - (navigationEntry?.startTime ?? 0)
    );
    console.info("[RivalMapPerf] dashboard-ready", JSON.stringify({
      totalDashboardReadyMs,
      serverPerformance,
      initialQueryTimings: initialData.queryTimings,
      hasInitialData,
      initialSignalCount: initialData.developments.length,
    }));
    // This metric is for the first hydrated dashboard render only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      const savedLayout = window.localStorage.getItem("rivalmap:dashboard-layout");
      if (savedLayout === "explorer" || savedLayout === "command-centre") {
        setDashboardMode(savedLayout);
      }
    } catch {
      // Use the CEO-first Command Centre when browser storage is unavailable.
    }
  }, []);

  const changeDashboardMode = (mode: "command-centre" | "explorer") => {
    setDashboardMode(mode);
    try {
      window.localStorage.setItem("rivalmap:dashboard-layout", mode);
    } catch {
      // Keep the selected layout active for this session if storage is unavailable.
    }
  };

  useEffect(() => {
    let active = true;
    async function loadLifestyleServiceMix() {
      setServiceMixLoading(true);
      setServiceMixError(null);
      try {
        const result = await fetchBusinessServiceMix();
        if (!active) return;
        setServiceMixCompanies(result.companies);
        setServiceMixEntries(result.entries);
        setServiceMixCheckedAt(result.checkedAt);
      } catch (error) {
        console.error("Failed to load Lifestyle service mix.", error);
        if (active) setServiceMixError("Could not load evidence-backed service positioning from the workspace.");
      } finally {
        if (active) setServiceMixLoading(false);
      }
    }
    void loadLifestyleServiceMix();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setGlobalSearchQuery(params.get("search") ?? "");
    const handleGlobalSearch = (event: Event) => {
      const custom = event as CustomEvent<string>;
      setGlobalSearchQuery(custom.detail ?? "");
    };
    window.addEventListener("rivalmap:global-search", handleGlobalSearch);
    return () => window.removeEventListener("rivalmap:global-search", handleGlobalSearch);
  }, []);

  const filteredIntelligence = useMemo(() => {
    const dateForBasis = (item: IntelligenceSignal) => {
      if (dateBasis === "detected") return item.detectedAt ?? item.date;
      return parseSignalDate(item.source?.publishedAt) ? item.source?.publishedAt as string : item.date;
    };

    return allSignals.filter((item) => {
      if (!isWithinTimeFilter(dateForBasis(item), filters.time, customStartDate, customEndDate)) return false;

      const query = normalizeSearchText(globalSearchQuery);
      if (query) {
        const searchable = normalizeSearchText([
          item.title, item.summary, item.company.name, item.type, item.category,
          item.pillar, item.geography, item.businessLine, item.source?.name,
        ].filter(Boolean).join(" "));
        if (!searchable.includes(query)) return false;
      }

      if (filters.competitor.length > 0 && !filters.competitor.some((selected) => {
        return normalizeSearchText(selected) === normalizeSearchText(item.company.name) ||
          normalizeSearchText(selected) === normalizeSearchText(item.company.slug);
      })) return false;

      if (filters.signal.length > 0 && !filters.signal.some((selected) =>
        matchesNormalizedOption([item.type, item.category, item.pillar], selected)
      )) return false;

      if (filters.geography.length > 0 && !filters.geography.some((selected) =>
        matchesNormalizedOption([item.geography], selected)
      )) return false;

      if (filters.businessLine.length > 0 && !filters.businessLine.some((selected) =>
        matchesNormalizedOption([item.businessLine], selected)
      )) return false;

      if (filters.function.length > 0 && !filters.function.some((selected) =>
        matchesNormalizedOption([item.function, inferSignalFunction(item)], selected)
      )) return false;

      return true;
    }).map((item) => {
      // Keep all dashboard components consistent with the active date basis.
      // The original publication timestamp remains preserved in source.publishedAt.
      const activeDate = dateForBasis(item);
      const parsed = parseSignalDate(activeDate);
      return parsed ? {
        ...item,
        date: parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
      } : item;
    });
  }, [allSignals, filters, customStartDate, customEndDate, globalSearchQuery, dateBasis]);

  // The activity digest is deliberately independent from the dashboard's
  // Detected/Event time basis. It uses source publication dates only and keeps
  // the active search and facet filters, but always stays within a rolling week.
  const feedIntelligence = useMemo(() => {
    const now = Date.now();
    const cutoff = now - 7 * 24 * 60 * 60 * 1000;
    const query = normalizeSearchText(globalSearchQuery);

    return allSignals.filter((item) => {
      const publishedAt = parseSignalDate(item.source?.publishedAt);
      if (!publishedAt || publishedAt.getTime() < cutoff || publishedAt.getTime() > now) return false;

      if (query) {
        const searchable = normalizeSearchText([
          item.title, item.summary, item.company.name, item.type, item.category,
          item.pillar, item.geography, item.businessLine, item.source?.name,
        ].filter(Boolean).join(" "));
        if (!searchable.includes(query)) return false;
      }

      if (filters.competitor.length > 0 && !filters.competitor.some((selected) =>
        normalizeSearchText(selected) === normalizeSearchText(item.company.name) ||
        normalizeSearchText(selected) === normalizeSearchText(item.company.slug)
      )) return false;
      if (filters.signal.length > 0 && !filters.signal.some((selected) =>
        matchesNormalizedOption([item.type, item.category, item.pillar], selected)
      )) return false;
      if (filters.geography.length > 0 && !filters.geography.some((selected) =>
        matchesNormalizedOption([item.geography], selected)
      )) return false;
      if (filters.businessLine.length > 0 && !filters.businessLine.some((selected) =>
        matchesNormalizedOption([item.businessLine], selected)
      )) return false;
      if (filters.function.length > 0 && !filters.function.some((selected) =>
        matchesNormalizedOption([item.function, inferSignalFunction(item)], selected)
      )) return false;

      return true;
    }).map((item) => {
      const publishedAt = parseSignalDate(item.source?.publishedAt) as Date;
      return {
        ...item,
        date: publishedAt.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      };
    }).sort((a, b) =>
      (parseSignalDate(b.source?.publishedAt)?.getTime() ?? 0) -
      (parseSignalDate(a.source?.publishedAt)?.getTime() ?? 0)
    );
  }, [
    allSignals,
    filters.competitor,
    filters.signal,
    filters.geography,
    filters.businessLine,
    filters.function,
    globalSearchQuery,
  ]);

  const trackedCompetitorCount = trackedCompetitors.filter((competitor) =>
    competitor.isTracked && !competitor.isPrimary
  ).length;

  const toggleSection = (id: keyof typeof sectionVisibility) => {
    setSectionVisibility((previous) => ({ ...previous, [id]: !previous[id] }));
  };

  const setAllSections = (isOpen: boolean) => {
    setSectionVisibility({
      brief: isOpen,
      feed: isOpen,
      landscape: isOpen,
      mix: isOpen,
      expansion: isOpen,
    });
  };

  const selectMetric = (metric: "signals" | "competitors" | "themes") => {
    const target = metric === "competitors" ? "landscape" : metric === "themes" ? "brief" : "feed";
    setAllSections(true);
    window.requestAnimationFrame(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const selectSignal = (type: string) => {
    const normalized = normalizeSignalType(type);
    const filterValue = type === "All Signals" || type === "Developments"
      ? ""
      : normalized === "Product"
        ? "Product / Service"
        : normalized;
    // A drill-down should never inherit unrelated facets and accidentally
    // produce an empty dashboard. Keep the chosen date window, reset the rest.
    setFilters((previous) => ({
      ...previous,
      competitor: [],
      signal: filterValue ? [filterValue] : [],
      geography: [],
      businessLine: [],
      function: [],
    }));
    setAllSections(true);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      document.getElementById("feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  };

  const selectCompetitor = (name: string, signalType?: string) => {
    const normalized = signalType ? normalizeSignalType(signalType) : "";
    const filterValue = normalized === "Product" ? "Product / Service" : normalized;
    setFilters((previous) => ({
      ...previous,
      competitor: [name],
      signal: filterValue ? [filterValue] : [],
      geography: [],
      businessLine: [],
      function: [],
    }));
    setAllSections(true);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      document.getElementById("feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  };

  const selectDateRange = (start: string, end: string) => {
    setCustomStartDate(start);
    setCustomEndDate(end);
    setFilters((previous) => ({ ...previous, time: "Custom" }));
    setAllSections(true);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      document.getElementById("feed")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  };

  if (!hasInitialData) {
    return (
      <InitialDashboardState
        loading={loading}
        error={refreshError}
        onRetry={() => void loadData()}
      />
    );
  }

  if (dashboardMode === "command-centre") {
    return (
      <CommandCentreDashboard
        intelligence={filteredIntelligence}
        allIntelligence={allSignals}
        dateBasis={dateBasis}
        feedIntelligence={feedIntelligence}
        competitors={trackedCompetitors}
        trackedCompetitorCount={trackedCompetitorCount}
        totalSignalCount={allSignals.length}
        pillarCounts={pillarCounts}
        filters={filters}
        onFiltersChange={setFilters}
        onTimeFilterChange={(time) => setFilters((previous) => ({ ...previous, time }))}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        onCustomStartDateChange={setCustomStartDate}
        onCustomEndDateChange={setCustomEndDate}
        globalSearchQuery={globalSearchQuery}
        onClearSearch={() => {
          setGlobalSearchQuery("");
          window.history.replaceState(null, "", window.location.pathname + window.location.hash);
          window.dispatchEvent(new CustomEvent("rivalmap:global-search", { detail: "" }));
        }}
        loading={loading}
        lastRefreshedAt={lastRefreshedAt}
        refreshError={refreshError}
        onSelectSignal={selectSignal}
        onSelectCompetitor={selectCompetitor}
        onOpenExplorer={() => changeDashboardMode("explorer")}
      />
    );
  }

  return (
    <div className="flex flex-col min-h-full">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 sm:px-6">
        <span className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-[var(--text-secondary)]">Intelligence Explorer</span>
        <button type="button" onClick={() => changeDashboardMode("command-centre")} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-[10px] font-extrabold text-white transition hover:opacity-90">
          <ArrowRight className="h-3 w-3 rotate-180" /> Back to Command Centre
        </button>
      </div>
      <IntelHeader
        intelligence={filteredIntelligence}
        competitors={trackedCompetitors}
        trackedCompetitorCount={trackedCompetitorCount}
        totalSignalCount={allSignals.length}
        loading={loading}
        filters={filters}
        onRestoreFilters={setFilters}
        timeFilter={filters.time ?? "Last 7 Days"}
        setTimeFilter={(time) => setFilters((previous) => ({ ...previous, time }))}
        customStartDate={customStartDate}
        customEndDate={customEndDate}
        onCustomStartDateChange={setCustomStartDate}
        onCustomEndDateChange={setCustomEndDate}
        onMetricClick={selectMetric}
        onSelectCompetitor={(name, signalType) => selectCompetitor(name, signalType)}
        onSelectSignal={selectSignal}
        onCollapseAll={() => setAllSections(false)}
        onExpandAll={() => setAllSections(true)}
      />
      {globalSearchQuery && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-blue-50/70 px-5 py-2.5">
          <p className="text-xs font-semibold text-blue-900">
            Search results for <span className="font-extrabold">“{globalSearchQuery}”</span>
            <span className="ml-2 text-blue-700">· {filteredIntelligence.length} matching signals in the active date range</span>
          </p>
          <button
            type="button"
            onClick={() => {
              setGlobalSearchQuery("");
              window.history.replaceState(null, "", window.location.pathname + window.location.hash);
              window.dispatchEvent(new CustomEvent("rivalmap:global-search", { detail: "" }));
            }}
            className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-[11px] font-bold text-blue-800 hover:bg-blue-100"
          >
            Clear search
          </button>
        </div>
      )}
      <div className="flex-1 bg-[#F7F9FC] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <div className="space-y-4">
          <CollapsibleSection
            id="brief"
            title="Executive Brief"
            subtitle="High-level metrics and active themes across the competitive set."
            isOpen={sectionVisibility.brief}
            onToggle={() => toggleSection("brief")}
            themeClass="bg-white border-slate-200"
          >
            <ExecutiveBrief
              intelligence={filteredIntelligence}
              dateBasis={dateBasis}
              onDateBasisChange={setDateBasis}
              lastUpdatedAt={lastRefreshedAt}
              refreshError={refreshError}
              onSelectSignal={selectSignal}
              onSelectCompetitor={selectCompetitor}
              onSelectDateRange={selectDateRange}
            />
          </CollapsibleSection>

          <CollapsibleSection
            id="feed"
            title="What Changed"
            subtitle="Source-published developments from the last 7 days, ordered by publication date."
            isOpen={sectionVisibility.feed}
            onToggle={() => toggleSection("feed")}
            headerRight={
              <div className="hidden sm:flex items-center gap-1.5 rounded-md bg-sky-50 px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[0.12em] text-sky-700 ring-1 ring-inset ring-sky-100">
                <span>{feedIntelligence.length}</span>
                <span className="w-1 h-1 bg-[#4BCBEB] rounded-full mx-0.5" />
                <span>{loading ? "Syncing" : "Published · 7 days"}</span>
              </div>
            }
            themeClass="bg-white border-slate-200"
          >
            <WhatChanged initialData={feedIntelligence} />
          </CollapsibleSection>

          <CollapsibleSection
            id="landscape"
            title="Competitive Landscape"
            subtitle="A structural view of the market, ranked by recent strategic activity."
            isOpen={sectionVisibility.landscape}
            onToggle={() => toggleSection("landscape")}
            headerRight={
              <div className="hidden sm:flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[0.12em] text-emerald-700 ring-1 ring-inset ring-emerald-100">
                <span>{trackedCompetitorCount}</span>
                <span className="w-1 h-1 bg-[#1BCFB4] rounded-full mx-0.5" />
                <span>Tracked Competitors</span>
              </div>
            }
            themeClass="bg-white border-slate-200"
          >
            <CompetitiveLandscape intelligence={filteredIntelligence} filters={filters} />
          </CollapsibleSection>

          <BusinessServiceMix
            filters={filters}
            companies={serviceMixCompanies}
            entries={serviceMixEntries}
            checkedAt={serviceMixCheckedAt}
            isLoading={serviceMixLoading}
            loadError={serviceMixError}
            isCollapsed={!sectionVisibility.mix}
            onToggle={() => toggleSection("mix")}
          />

          <CompetitiveExpansion
            filters={filters}
            isCollapsed={!sectionVisibility.expansion}
            onToggle={() => toggleSection("expansion")}
          />
        </div>
      </div>
    </div>
  );
}
