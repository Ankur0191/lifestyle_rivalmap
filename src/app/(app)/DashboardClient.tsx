"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import IntelHeader from "@/components/intel/IntelHeader";
import CommandCentreDashboard from "@/components/intel/CommandCentreDashboard";
import WhatChanged from "@/components/intel/WhatChanged";
import ExecutiveBrief from "@/components/intel/ExecutiveBrief";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import CompetitiveLandscape from "@/components/intel/CompetitiveLandscape";
import WorkspaceServiceMix from "./service-mix/WorkspaceServiceMix";
import CompetitiveExpansion from "@/components/intel/CompetitiveExpansion";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import { FilterState, IntelligenceSignal } from "@/lib/types";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import { refreshDashboardData } from "./actions";
import { useNotificationFeed } from "@/components/notifications/NotificationCenter";
import type { IntelligenceNotificationRow } from "@/lib/supabase/types";
import type { CompetitorRow, DevelopmentRow } from "@/lib/supabase/types";
import type { PillarCountMap } from "@/lib/intelligence/ticPillars";
import { isDigitalTechnologyRecord } from "@/lib/intelligence/visibility";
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



type NotificationCompetitor = { name: string; slug?: string };

function notificationToSignal(
  notification: IntelligenceNotificationRow,
  competitorsById: Record<string, NotificationCompetitor>,
): IntelligenceSignal {
  const payload = notification.payload && typeof notification.payload === "object" && !Array.isArray(notification.payload)
    ? notification.payload as Record<string, unknown>
    : {};
  const competitor = competitorsById[notification.competitor_id];
  const companyName = String(payload.company_name ?? competitor?.name ?? "Unknown competitor");
  const companySlug = String(payload.company_slug ?? competitor?.slug ?? slugifyCompany(companyName));
  const rawEvent = notification.event_type.toLowerCase();
  const category = typeof payload.category === "string" && payload.category.trim() ? payload.category : undefined;
  const type = rawEvent.includes("social") ? "Social"
    : rawEvent.includes("hiring") ? "Hiring"
      : rawEvent.includes("governance") ? "Leadership"
        : rawEvent.includes("financial") ? "Financial"
          : rawEvent.includes("industrial") ? "Industrial"
            : rawEvent.includes("technology") ? "Technology"
              : category ?? normalizeSignalType(notification.event_type);
  const publishedValue = payload.published_at ?? payload.source_published_at ?? payload.posted_at;
  const publishedAt = typeof publishedValue === "string" && publishedValue.trim() ? publishedValue : undefined;
  const activityDate = parseSignalDate(publishedAt) ?? parseSignalDate(notification.created_at);
  const sourceName = String(payload.source_title ?? payload.platform ?? payload.source_domain ?? "RivalMap intelligence");
  return {
    id: notification.entity_type === "development" && notification.entity_id ? notification.entity_id : notification.id,
    company: { name: companyName, slug: companySlug },
    pillar: notification.pillar,
    type,
    category: category ?? type,
    title: notification.title,
    summary: notification.summary ?? "",
    whyItMatters: typeof payload.strategic_implication === "string"
      ? payload.strategic_implication
      : typeof payload.recommended_action === "string" ? payload.recommended_action : undefined,
    date: activityDate?.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) ?? "",
    detectedAt: notification.created_at,
    geography: typeof payload.geography === "string" ? payload.geography : typeof payload.location === "string" ? payload.location : undefined,
    businessLine: typeof payload.business_line === "string" ? payload.business_line : typeof payload.service_line === "string" ? payload.service_line : undefined,
    source: {
      name: sourceName,
      url: notification.source_url || undefined,
      ...(publishedAt ? { publishedAt } : {}),
    },
  };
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
  userName?: string | null;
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
  userName = null,
  demoMode = false,
  serverPerformance,
}: DashboardClientProps) {
  const { notifications: liveNotifications, competitorsById } = useNotificationFeed();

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
    () => initialData.developments.map((development) =>
      signalFromDevelopment(development, initialCompetitors)
    ),
    [initialData.developments, initialCompetitors],
  );

  const [trackedCompetitors, setTrackedCompetitors] = useState<DashboardCompetitor[]>(
    () => initialCompetitors.length > 0 ? initialCompetitors : demoMode ? FALLBACK_COMPETITORS : [],
  );
  const [developmentSignals, setDevelopmentSignals] = useState<IntelligenceSignal[]>(
    () => initialSignals.length > 0 ? initialSignals : demoMode ? MOCK_INTELLIGENCE : [],
  );
  const allSignals = useMemo(() => {
    const byId = new Map<string, IntelligenceSignal>();
    for (const signal of developmentSignals) {
      if (isDigitalTechnologyRecord(signal as unknown as Record<string, unknown>)) continue;
      byId.set(signal.id, signal);
    }
    for (const notification of liveNotifications) {
      const signal = notificationToSignal(notification, competitorsById);
      if (isDigitalTechnologyRecord(signal as unknown as Record<string, unknown>)) continue;
      const existing = byId.get(signal.id);
      byId.set(signal.id, existing ? { ...signal, ...existing, detectedAt: existing.detectedAt ?? signal.detectedAt } : signal);
    }
    return [...byId.values()].sort((a, b) => {
      const aAt = parseSignalDate(a.detectedAt) ?? parseSignalDate(a.source?.publishedAt) ?? new Date(0);
      const bAt = parseSignalDate(b.detectedAt) ?? parseSignalDate(b.source?.publishedAt) ?? new Date(0);
      return bAt.getTime() - aAt.getTime();
    });
  }, [developmentSignals, liveNotifications, competitorsById]);
  const [hasInitialData, setHasInitialData] = useState(!initialLoadError);
  const [loading, setLoading] = useState(Boolean(initialLoadError));
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(initialData.fetchedAt);
  const [pillarCounts, setPillarCounts] = useState<PillarCountMap>(initialData.pillarCounts);
  const [refreshError, setRefreshError] = useState<string | null>(initialLoadError);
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
      setDevelopmentSignals(result.developments.map((development) =>
        signalFromDevelopment(
          development,
          dashboardCompetitors.length > 0 ? dashboardCompetitors : FALLBACK_COMPETITORS
        )
      ));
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
      const activityAt = parseSignalDate(item.detectedAt) ?? parseSignalDate(item.source?.publishedAt) ?? parseSignalDate(item.date);
      if (!activityAt || activityAt.getTime() < cutoff || activityAt.getTime() > now) return false;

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
      const activityAt = (parseSignalDate(item.detectedAt) ?? parseSignalDate(item.source?.publishedAt) ?? parseSignalDate(item.date)) as Date;
      return {
        ...item,
        date: activityAt.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      };
    }).sort((a, b) =>
      ((parseSignalDate(b.detectedAt) ?? parseSignalDate(b.source?.publishedAt) ?? parseSignalDate(b.date))?.getTime() ?? 0) -
      ((parseSignalDate(a.detectedAt) ?? parseSignalDate(a.source?.publishedAt) ?? parseSignalDate(a.date))?.getTime() ?? 0)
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
        userName={userName}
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
            subtitle="Recent intelligence across every connected pillar, ordered by latest activity."
            isOpen={sectionVisibility.feed}
            onToggle={() => toggleSection("feed")}
            headerRight={
              <div className="hidden sm:flex items-center gap-1.5 rounded-md bg-sky-50 px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[0.12em] text-sky-700 ring-1 ring-inset ring-sky-100">
                <span>{feedIntelligence.length}</span>
                <span className="w-1 h-1 bg-[#4BCBEB] rounded-full mx-0.5" />
                <span>{loading ? "Syncing" : "Live intelligence · 7 days"}</span>
              </div>
            }
            themeClass="bg-white border-slate-200"
          >
            <WhatChanged initialData={feedIntelligence} competitors={trackedCompetitors} />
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

          <WorkspaceServiceMix filters={filters} isCollapsed={!sectionVisibility.mix} onToggle={() => toggleSection("mix")} />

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
