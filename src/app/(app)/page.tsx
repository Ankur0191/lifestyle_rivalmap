"use client";

import { useEffect, useMemo, useState } from "react";
import IntelHeader from "@/components/intel/IntelHeader";
import IntelFilters from "@/components/intel/IntelFilters";
import WhatChanged from "@/components/intel/WhatChanged";
import ExecutiveBrief from "@/components/intel/ExecutiveBrief";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import CompetitiveLandscape from "@/components/intel/CompetitiveLandscape";
import BusinessServiceMix from "@/components/intel/BusinessServiceMix";
import CompetitiveExpansion from "@/components/intel/CompetitiveExpansion";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import { FilterState, IntelligenceSignal } from "@/lib/types";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import { fetchAllDevelopments } from "./actions";
import { fetchAllCompetitors } from "./competitors/actions";
import { fetchBusinessServiceMix } from "./service-mix/actions";
import type { ServiceMixCompany, ServiceMixEntry } from "@/data/serviceMix";
import type { DevelopmentRow } from "@/lib/supabase/types";
import { useOrgContext } from "@/lib/context/OrgContext";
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
  isPrimary: boolean;
  isTracked: boolean;
};

type DashboardCompetitorRecord = {
  id: string;
  slug: string;
  name: string;
  domain?: string | null;
  logo_url?: string | null;
  is_primary?: boolean | null;
  is_tracked?: boolean | null;
  external_reference?: string | null;
};

function toDashboardCompetitor(row: DashboardCompetitorRecord): DashboardCompetitor {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    domain: row.domain ?? null,
    logoUrl: row.logo_url ?? null,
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
  isPrimary: Boolean(competitor.isPrimary),
  isTracked: Boolean(competitor.isTracked),
}));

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
    pillar: development.category || normalizeSignalType(rawType),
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

export default function IntelPage() {
  const { organizationId } = useOrgContext();
  const [filters, setFilters] = useState<FilterState>({
    competitor: [],
    signal: [],
    geography: [],
    businessLine: [],
    function: [],
    time: "Last 90 Days",
  });
  // Default to when RivalMap discovered the signal so newly ingested records are visible;
  // users can switch to source event date to analyze when the underlying event happened.
  const [dateBasis, setDateBasis] = useState<"detected" | "event">("detected");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");

  const [sectionVisibility, setSectionVisibility] = useState({
    brief: true,
    feed: true,
    landscape: true,
    mix: true,
    expansion: true,
  });

  const [trackedCompetitors, setTrackedCompetitors] = useState<DashboardCompetitor[]>(FALLBACK_COMPETITORS);
  const [serviceMixCompanies, setServiceMixCompanies] = useState<ServiceMixCompany[]>([]);
  const [serviceMixEntries, setServiceMixEntries] = useState<ServiceMixEntry[]>([]);
  const [serviceMixCheckedAt, setServiceMixCheckedAt] = useState<string | null>(null);
  const [serviceMixLoading, setServiceMixLoading] = useState(true);
  const [serviceMixError, setServiceMixError] = useState<string | null>(null);
  const [allSignals, setAllSignals] = useState<IntelligenceSignal[]>(MOCK_INTELLIGENCE);
  const [loading, setLoading] = useState(true);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let lastAttemptAt = 0;

    async function loadData() {
      if (!active || inFlight) return;
      inFlight = true;
      lastAttemptAt = Date.now();

      try {
        // Isolate the two reads: a competitor lookup problem should not stop
        // fresh development records from reaching the activity graph.
        const [developmentsResponse, competitorsResponse] = await Promise.allSettled([
          fetchAllDevelopments(),
          fetchAllCompetitors(organizationId),
        ]);

        if (!active) return;

        let dashboardCompetitors: (DashboardCompetitor & { externalId?: string })[] = FALLBACK_COMPETITORS;
        if (competitorsResponse.status === "fulfilled") {
          const rows = (competitorsResponse.value ?? []) as DashboardCompetitorRecord[];
          dashboardCompetitors = rows.map((row) => ({
            ...toDashboardCompetitor(row),
            externalId: row.external_reference ?? undefined,
          }));
          if (dashboardCompetitors.length > 0) setTrackedCompetitors(dashboardCompetitors);
        } else {
          console.error("Failed to refresh intelligence competitors.", competitorsResponse.reason);
        }

        if (developmentsResponse.status === "rejected") {
          throw developmentsResponse.reason;
        }

        const developments = developmentsResponse.value ?? [];
        if (developments.length > 0) {
          setAllSignals(developments.map((development) =>
            signalFromDevelopment(
              development,
              dashboardCompetitors.length > 0 ? dashboardCompetitors : FALLBACK_COMPETITORS
            )
          ));
        } else {
          // Keep the demo experience usable when the source table is genuinely empty.
          setAllSignals(MOCK_INTELLIGENCE);
        }

        setLastRefreshedAt(new Date().toISOString());
        setRefreshError(null);
      } catch (err) {
        console.error("Failed to refresh intelligence for Intel page; keeping the last available data.", err);
        if (active) setRefreshError("Latest refresh failed. Showing the last available signal data.");
      } finally {
        inFlight = false;
        if (active) setLoading(false);
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastAttemptAt >= 15_000) {
        void loadData();
      }
    };

    void loadData();
    // Poll server-side reads so new rows arriving in Supabase also replot the
    // chart, even when Postgres Realtime isn't enabled for the developments table.
    const refreshTimer = window.setInterval(() => void loadData(), 60_000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [organizationId]);


  useEffect(() => {
    let active = true;

    async function loadServiceMix() {
      if (!organizationId) {
        setServiceMixCompanies([]);
        setServiceMixEntries([]);
        setServiceMixCheckedAt(null);
        setServiceMixLoading(false);
        return;
      }

      setServiceMixLoading(true);
      setServiceMixError(null);
      try {
        const result = await fetchBusinessServiceMix();
        if (!active) return;
        setServiceMixCompanies(result.companies);
        setServiceMixEntries(result.entries);
        setServiceMixCheckedAt(result.checkedAt);
      } catch (error) {
        console.error("Failed to load sourced business service mix.", error);
        if (active) {
          setServiceMixError("Could not load sourced service positioning from Supabase.");
          setServiceMixCompanies([]);
          setServiceMixEntries([]);
          setServiceMixCheckedAt(null);
        }
      } finally {
        if (active) setServiceMixLoading(false);
      }
    }

    void loadServiceMix();
    return () => { active = false; };
  }, [organizationId]);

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

  return (
    <div className="flex flex-col min-h-full">
      <IntelHeader
        intelligence={filteredIntelligence}
        competitors={trackedCompetitors}
        trackedCompetitorCount={trackedCompetitorCount}
        loading={loading}
        filters={filters}
        onRestoreFilters={setFilters}
        timeFilter={filters.time ?? "Last 90 Days"}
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 bg-violet-50/70 px-5 py-2.5">
          <p className="text-xs font-semibold text-violet-900">
            Search results for <span className="font-extrabold">“{globalSearchQuery}”</span>
            <span className="ml-2 text-violet-600">· {filteredIntelligence.length} matching signals in the active date range</span>
          </p>
          <button
            type="button"
            onClick={() => {
              setGlobalSearchQuery("");
              window.history.replaceState(null, "", window.location.pathname + window.location.hash);
              window.dispatchEvent(new CustomEvent("rivalmap:global-search", { detail: "" }));
            }}
            className="rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-[11px] font-bold text-violet-700 hover:bg-violet-100"
          >
            Clear search
          </button>
        </div>
      )}
      <IntelFilters
        filters={filters}
        setFilters={setFilters}
        resultCount={filteredIntelligence.length}
        totalCount={allSignals.length}
      />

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
            subtitle="The latest verified intelligence across all selected competitors."
            isOpen={sectionVisibility.feed}
            onToggle={() => toggleSection("feed")}
            headerRight={
              <div className="hidden sm:flex items-center gap-1.5 rounded-md bg-sky-50 px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[0.12em] text-sky-700 ring-1 ring-inset ring-sky-100">
                <span>{filteredIntelligence.length}</span>
                <span className="w-1 h-1 bg-[#4BCBEB] rounded-full mx-0.5" />
                <span>{loading ? "Loading" : "Developments"}</span>
              </div>
            }
            themeClass="bg-white border-slate-200"
          >
            <WhatChanged initialData={filteredIntelligence} />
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
