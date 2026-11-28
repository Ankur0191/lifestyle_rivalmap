"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  BriefcaseBusiness,
  CheckCircle2,
  CircleDollarSign,
  Cpu,
  FileSearch,
  Globe2,
  Handshake,
  Landmark,
  Lightbulb,
  Network,
  Search,
  Layers3,
  ShieldAlert,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { FilterState, IntelligenceSignal } from "@/lib/types";
import type { PillarCountMap } from "@/lib/intelligence/ticPillars";
import { TIME_FILTERS } from "@/lib/constants";
import { inferSignalFunction, matchesNormalizedOption, normalizeSearchText, normalizeSignalType, parseSignalDate } from "@/lib/intelligence/normalization";
import IntelFilters from "@/components/intel/IntelFilters";
import CompanyLogo from "@/components/ui/CompanyLogo";
import CommandCentreVisuals from "@/components/intel/CommandCentreVisuals";
import ExecutiveCopilot from "@/components/intel/ExecutiveCopilot";

type DashboardCompetitor = {
  id: string;
  slug: string;
  name: string;
  domain?: string | null;
  logoUrl?: string | null;
  revenue?: string | null;
  growth?: string | null;
  isPrimary: boolean;
  isTracked: boolean;
};

type CommandCentreProps = {
  intelligence: IntelligenceSignal[];
  allIntelligence: IntelligenceSignal[];
  dateBasis: "detected" | "event";
  feedIntelligence: IntelligenceSignal[];
  competitors: DashboardCompetitor[];
  trackedCompetitorCount: number;
  totalSignalCount: number;
  pillarCounts: PillarCountMap;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  onTimeFilterChange: (value: string) => void;
  customStartDate: string;
  customEndDate: string;
  onCustomStartDateChange: (value: string) => void;
  onCustomEndDateChange: (value: string) => void;
  globalSearchQuery: string;
  onClearSearch: () => void;
  loading: boolean;
  lastRefreshedAt: string | null;
  refreshError: string | null;
  onSelectSignal: (type: string) => void;
  onSelectCompetitor: (name: string, signalType?: string) => void;
  onOpenExplorer: () => void;
};

const PILLARS: Array<{
  slug: keyof PillarCountMap;
  name: string;
  description: string;
  icon: LucideIcon;
  href: string;
}> = [
  { slug: "business-description", name: "Business Description", description: "Company profiles and business footprint", icon: Building2, href: "/pillars/business-description" },
  { slug: "financial-intelligence", name: "Financial Intelligence", description: "Financial performance and disclosures", icon: CircleDollarSign, href: "/pillars/financial-intelligence" },
  { slug: "ma-intelligence", name: "M&A Intelligence", description: "Acquisitions, divestments and ownership", icon: Handshake, href: "/pillars/ma-intelligence" },
  { slug: "business-insights", name: "Business Insights", description: "Executive signals and synthesized context", icon: Lightbulb, href: "/pillars/business-insights" },
  { slug: "governance-intelligence", name: "Governance Intelligence", description: "Leadership, boards and governance", icon: Landmark, href: "/pillars/governance-intelligence" },
  { slug: "commercial-intelligence", name: "Commercial Intelligence", description: "Services, contracts and market activity", icon: BriefcaseBusiness, href: "/pillars/commercial-intelligence" },
  { slug: "digital-social-intelligence", name: "Digital & Social Intelligence", description: "Digital presence and social activity", icon: Network, href: "/pillars/digital-social-intelligence" },
  { slug: "business-clients-intelligence", name: "Business & Clients Intelligence", description: "Customers, relationships and contracts", icon: Users, href: "/pillars/business-clients-intelligence" },
  { slug: "threat-predictive-ai", name: "Threat & Predictive AI", description: "Emerging risks and forward-looking signals", icon: ShieldAlert, href: "/pillars/threat-predictive-ai" },
  { slug: "corporate-intelligence", name: "Corporate Intelligence", description: "Corporate structure and leadership context", icon: FileSearch, href: "/pillars/corporate-intelligence" },
  { slug: "technology-intelligence", name: "Technology Intelligence", description: "Technology, products and innovation", icon: Cpu, href: "/pillars/technology-intelligence" },
  { slug: "market-competitive", name: "Market & Competitive", description: "Competitor landscape and market shifts", icon: BarChart3, href: "/pillars/market-competitive" },
];

function signalTimestamp(signal: IntelligenceSignal) {
  return parseSignalDate(signal.source?.publishedAt) ?? parseSignalDate(signal.date);
}

function formatSignalDate(signal: IntelligenceSignal) {
  const date = signalTimestamp(signal);
  return date
    ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "Date unavailable";
}

function formatRefreshTime(value: string | null) {
  if (!value) return "Waiting for first refresh";
  return new Date(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function PanelTitle({ eyebrow, title, detail, action }: {
  eyebrow?: string;
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)]/80 px-5 py-4 sm:px-6">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">
            <span className="h-1 w-4 rounded-full bg-[var(--accent)]" />
            {eyebrow}
          </p>
        )}
        <h2 className="text-[16px] font-extrabold tracking-[-0.025em] text-[var(--text-primary)]">{title}</h2>
        {detail && <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-[var(--text-secondary)]">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

function MiniSparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  const max = Math.max(1, ...values);
  const points = values.map((value, index) => ({
    x: 2 + (index * 96) / Math.max(1, values.length - 1),
    y: 30 - (value / max) * 25,
  }));
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  return (
    <svg viewBox="0 0 100 34" role="img" aria-label={label} className="h-8 w-full overflow-visible">
      <path d={path} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      {points.length > 0 && <circle cx={points[points.length - 1].x} cy={points[points.length - 1].y} r="2.8" fill={color} stroke="var(--surface)" strokeWidth="1.5" />}
    </svg>
  );
}

function MetricCard({ label, value, detail, icon: Icon, onClick, accent, trendLabel, trendPositive, trendNeutral, meaning, sparklineValues }: {
  label: string;
  value: string | number;
  detail: string;
  icon: LucideIcon;
  onClick?: () => void;
  accent: string;
  trendLabel?: string | null;
  trendPositive?: boolean | null;
  trendNeutral?: boolean;
  meaning?: string;
  sparklineValues: number[];
}) {
  const content = (
    <div className="relative flex min-h-[88px] flex-col justify-between gap-1.5 overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -right-7 -top-8 h-20 w-20 rounded-full blur-2xl opacity-30" style={{ background: accent }} />
      <div className="relative flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] border" style={{ color: accent, borderColor: `color-mix(in srgb, ${accent} 26%, var(--border))`, background: `color-mix(in srgb, ${accent} 11%, var(--surface))` }}>
            <Icon className="h-3.5 w-3.5" strokeWidth={2.2} />
          </span>
          <p className="truncate text-[10px] font-extrabold tracking-tight text-[var(--text-secondary)]">{label}</p>
        </div>
        {trendLabel && (
          <span title={meaning || "Compared with the immediately preceding equal-length period"} className={`inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-black tabular-nums ${trendNeutral ? "bg-[var(--status-info-soft)] text-[var(--status-info)]" : trendPositive === false ? "bg-[var(--status-critical-soft)] text-[var(--status-critical)]" : "bg-[var(--status-positive-soft)] text-[var(--status-positive)]"}`}>
            {trendPositive === false ? <TrendingDown className="h-2.5 w-2.5" /> : <TrendingUp className="h-2.5 w-2.5" />}
            {trendLabel}
          </span>
        )}
      </div>
      <div className="relative grid grid-cols-[minmax(72px,.72fr)_minmax(0,1.28fr)] items-center gap-3">
        <p className="font-display text-[26px] font-black leading-none tracking-[-0.045em] tabular-nums text-[var(--text-primary)]">{value}</p>
        <div className="min-w-0">
          <MiniSparkline values={sparklineValues} color={accent} label={`${label} daily activity over the last 30 days`} />
        </div>
      </div>
      <div className="relative flex min-w-0 items-center justify-between gap-2 text-[8px] leading-relaxed text-[var(--text-muted)]">\n        <p title={detail} className="min-w-0 truncate">{detail}</p>\n        <span className="shrink-0 font-semibold uppercase tracking-[0.1em]">Daily · 30D</span>\n      </div>
    </div>
  );

  const className = "group relative min-w-0 overflow-hidden rounded-[16px] border border-[var(--border)] border-t-[3px] bg-[var(--surface)] px-3 py-2 shadow-[var(--card-shadow)] transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";
  return onClick ? (
    <button type="button" onClick={onClick} className={className} style={{ borderTopColor: accent }}>{content}</button>
  ) : (
    <div className={className} style={{ borderTopColor: accent }}>{content}</div>
  );
}

function IntelligenceOrbit({ signalCount, competitorCount, leadCategory, marketCount }: {
  signalCount: number;
  competitorCount: number;
  leadCategory: string;
  marketCount: number;
}) {
  return (
    <div className="relative mx-auto h-[142px] w-full max-w-[500px] lg:ml-auto lg:mr-0 lg:h-[154px]">
      <svg viewBox="0 0 560 260" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="rm-mountain-back" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#A8B9FF" stopOpacity=".82" />
            <stop offset="52%" stopColor="#8F86E8" stopOpacity=".56" />
            <stop offset="100%" stopColor="#F5A4C8" stopOpacity=".24" />
          </linearGradient>
          <linearGradient id="rm-mountain-front" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#DDE5FF" stopOpacity=".96" />
            <stop offset="50%" stopColor="#A2A8F4" stopOpacity=".7" />
            <stop offset="100%" stopColor="#6E62C8" stopOpacity=".42" />
          </linearGradient>
          <linearGradient id="rm-mountain-glow" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#F3A8C8" />
            <stop offset="45%" stopColor="#F8D6E6" />
            <stop offset="100%" stopColor="#A6B9FF" />
          </linearGradient>
        </defs>
        <circle cx="420" cy="96" r="94" fill="#FFFFFF" opacity=".12" />
        <path d="M0 224 L62 178 L102 196 L174 105 L222 158 L292 74 L341 136 L402 42 L449 114 L498 88 L560 160 L560 260 L0 260Z" fill="url(#rm-mountain-back)" />
        <path d="M0 236 L58 199 L103 213 L174 130 L211 170 L292 96 L332 152 L402 65 L444 127 L498 111 L560 183 L560 260 L0 260Z" fill="url(#rm-mountain-front)" />
        <path d="M147 136 L174 105 L195 137 L181 129 L174 115 L165 132Z M268 119 L292 74 L316 121 L295 104 L290 88 L280 111Z M382 92 L402 42 L430 100 L408 77 L402 56 L394 84Z" fill="#FFFFFF" opacity=".82" />
        <path d="M0 225 C95 212 114 221 180 204 S299 197 362 210 S481 197 560 185" fill="none" stroke="url(#rm-mountain-glow)" strokeWidth="2" opacity=".9" />
        <path d="M120 180 C192 138 248 156 310 132 S420 115 520 145" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="3 7" opacity=".62" />
        <path d="M175 105 L230 160 L292 74 L345 137 L402 42 L455 128" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity=".34" />
        {[{x:230,y:160},{x:292,y:74},{x:345,y:137},{x:402,y:42},{x:455,y:128},{x:520,y:145}].map((p,i)=>(
          <g key={i}><circle cx={p.x} cy={p.y} r="5" fill="#FFFFFF" opacity=".95"/><circle cx={p.x} cy={p.y} r="12" fill="none" stroke="#FFFFFF" opacity=".32"/></g>
        ))}
      </svg>

      <div className="absolute left-[2%] top-[16%] rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-white shadow-lg backdrop-blur-md">
        <p className="text-[8px] font-black uppercase tracking-[0.15em] text-white/65">Market signal</p>
        <p className="mt-0.5 max-w-[135px] truncate text-[10px] font-extrabold">{leadCategory}</p>
      </div>
      <div className="absolute right-[1%] top-[8%] rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-white shadow-lg backdrop-blur-md">
        <p className="text-[8px] font-black uppercase tracking-[0.15em] text-white/65">Signals in view</p>
        <p className="mt-0.5 text-[17px] font-black leading-none tabular-nums">{signalCount.toLocaleString()}</p>
      </div>
      <div className="absolute bottom-[4%] left-[16%] rounded-xl border border-white/25 bg-[#171033]/25 px-3 py-2 text-white shadow-lg backdrop-blur-md">
        <p className="text-[8px] font-black uppercase tracking-[0.15em] text-white/65">Competitive coverage</p>
        <p className="mt-0.5 text-[12px] font-extrabold">{competitorCount} tracked · {marketCount} markets</p>
      </div>
      <div className="absolute right-[18%] top-[49%] flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-blue-300/35 shadow-[0_0_0_8px_rgba(255,255,255,.09),0_0_36px_rgba(196,181,253,.75)] backdrop-blur-sm">
        <span className="h-2.5 w-2.5 rounded-full bg-white" />
      </div>
    </div>
  );
}


function signalSearchText(signal: IntelligenceSignal) {
  return normalizeSearchText([
    signal.type, signal.category, signal.pillar, signal.title,
    signal.summary, signal.implication, signal.whyItMatters,
  ].filter(Boolean).join(" "));
}

function isCompetitorMove(signal: IntelligenceSignal) {
  return /acquisition|acquire|merger|m\\s*&\\s*a|expansion|expand|launch|partnership|new facility|capacity|contract|investment|market entry|new service|product launch|leadership appointment/.test(signalSearchText(signal));
}

function isOpportunitySignal(signal: IntelligenceSignal) {
  return /opportunit|partnership|expansion|growth|market entry|new service|capacity|demand|investment|contract win|new product/.test(signalSearchText(signal));
}

function isStrategicRisk(signal: IntelligenceSignal) {
  return /risk|threat|regulat|compliance|lawsuit|penalty|investigation|sanction|pricing pressure|disruption|recall|cyber|security|litigation|fine|exposure/.test(signalSearchText(signal));
}

function dailySeries(
  signals: IntelligenceSignal[],
  dateBasis: "detected" | "event",
  predicate: (signal: IntelligenceSignal) => boolean,
) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - 29);
  const values = Array.from({ length: 30 }, () => 0);
  const dayMs = 24 * 60 * 60 * 1000;

  signals.forEach((signal) => {
    if (!predicate(signal)) return;
    const rawDate = dateBasis === "detected"
      ? signal.detectedAt ?? signal.date
      : signal.source?.publishedAt ?? signal.date;
    const parsed = parseSignalDate(rawDate);
    if (!parsed) return;
    const day = new Date(parsed);
    day.setHours(0, 0, 0, 0);
    const index = Math.floor((day.getTime() - start.getTime()) / dayMs);
    if (index >= 0 && index < values.length) values[index] += 1;
  });

  return values;
}

type Growth = { label: string | null; positive: boolean | null };

function growthFromCounts(current: number, previous: number, hasBaseline: boolean): Growth {
  if (!hasBaseline) return { label: null, positive: null };
  if (previous === 0) return current > 0 ? { label: "NEW", positive: true } : { label: null, positive: null };
  const percentage = Math.round(((current - previous) / previous) * 100);
  return { label: `${percentage > 0 ? "+" : ""}${percentage}%`, positive: percentage >= 0 };
}

function comparisonRange(time: string | undefined, startValue: string, endValue: string) {
  const now = new Date();
  let start: Date;
  let end: Date;

  if (time === "Custom") {
    if (!startValue && !endValue) return null;
    end = endValue ? new Date(`${endValue}T23:59:59.999`) : now;
    start = startValue
      ? new Date(`${startValue}T00:00:00`)
      : new Date(end.getTime() - 90 * 24 * 60 * 60 * 1000);
  } else {
    const days = time === "Last 7 Days" ? 7 : time === "Last 30 Days" ? 30 : 90;
    end = now;
    start = new Date(now);
    start.setDate(start.getDate() - days);
    start.setHours(0, 0, 0, 0);
  }

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return null;
  const duration = end.getTime() - start.getTime();
  return {
    start,
    end,
    previousStart: new Date(start.getTime() - duration),
    previousEnd: new Date(start.getTime() - 1),
  };
}

export default function CommandCentreDashboard({
  intelligence,
  allIntelligence,
  dateBasis,
  feedIntelligence,
  competitors,
  trackedCompetitorCount,
  totalSignalCount,
  pillarCounts,
  filters,
  onFiltersChange,
  onTimeFilterChange,
  customStartDate,
  customEndDate,
  onCustomStartDateChange,
  onCustomEndDateChange,
  globalSearchQuery,
  onClearSearch,
  loading,
  lastRefreshedAt,
  refreshError,
  onSelectSignal,
  onSelectCompetitor,
  onOpenExplorer,
}: CommandCentreProps) {
  const [pillarSearch, setPillarSearch] = useState("");
  const [pillarCoverage, setPillarCoverage] = useState<"all" | "connected" | "empty">("all");

  const visiblePillars = useMemo(() => {
    const query = normalizeSearchText(pillarSearch);
    return PILLARS.filter((pillar) => {
      const matchesSearch = !query || normalizeSearchText([pillar.name, pillar.description].join(" ")).includes(query);
      const count = pillarCounts[pillar.slug] ?? 0;
      const matchesCoverage = pillarCoverage === "all" ||
        (pillarCoverage === "connected" ? count > 0 : count === 0);
      return matchesSearch && matchesCoverage;
    });
  }, [pillarSearch, pillarCoverage, pillarCounts]);

  const themeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    intelligence.forEach((signal) => {
      const theme = normalizeSignalType(signal.type, signal.category, signal.pillar) || "Other";
      counts.set(theme, (counts.get(theme) ?? 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [intelligence]);

  const geographyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    intelligence.forEach((signal) => {
      const geography = signal.geography?.trim();
      if (geography) counts.set(geography, (counts.get(geography) ?? 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [intelligence]);

  const recentSignals = useMemo(() => {
    const source = feedIntelligence.length > 0 ? feedIntelligence : intelligence;
    return [...source]
      .sort((a, b) => (signalTimestamp(b)?.getTime() ?? 0) - (signalTimestamp(a)?.getTime() ?? 0))
      .slice(0, 5);
  }, [feedIntelligence, intelligence]);

  const geographyCount = useMemo(
    () => new Set(intelligence.map((signal) => signal.geography?.trim()).filter(Boolean)).size,
    [intelligence]
  );
  const sourceCount = useMemo(
    () => new Set(intelligence.map((signal) => signal.source?.name?.trim()).filter(Boolean)).size,
    [intelligence]
  );

  const activeFilterCount = [
    filters.competitor,
    filters.signal,
    filters.geography,
    filters.businessLine,
    filters.function,
  ].reduce((total, values) => total + (Array.isArray(values) ? values.length : 0), 0);

  const comparison = useMemo(() => {
    const range = comparisonRange(filters.time, customStartDate, customEndDate);
    const query = normalizeSearchText(globalSearchQuery);
    const facetMatches = (signal: IntelligenceSignal) => {
      if (query) {
        const searchable = normalizeSearchText([
          signal.title, signal.summary, signal.company.name, signal.type, signal.category,
          signal.pillar, signal.geography, signal.businessLine, signal.source?.name,
        ].filter(Boolean).join(" "));
        if (!searchable.includes(query)) return false;
      }
      if (filters.competitor.length > 0 && !filters.competitor.some((selected) =>
        normalizeSearchText(selected) === normalizeSearchText(signal.company.name) ||
        normalizeSearchText(selected) === normalizeSearchText(signal.company.slug)
      )) return false;
      if (filters.signal.length > 0 && !filters.signal.some((selected) =>
        matchesNormalizedOption([signal.type, signal.category, signal.pillar], selected)
      )) return false;
      if (filters.geography.length > 0 && !filters.geography.some((selected) =>
        matchesNormalizedOption([signal.geography], selected)
      )) return false;
      if (filters.businessLine.length > 0 && !filters.businessLine.some((selected) =>
        matchesNormalizedOption([signal.businessLine], selected)
      )) return false;
      if (filters.function.length > 0 && !filters.function.some((selected) =>
        matchesNormalizedOption([signal.function, inferSignalFunction(signal)], selected)
      )) return false;
      return true;
    };

    const timestamp = (signal: IntelligenceSignal) => {
      const value = dateBasis === "detected"
        ? signal.detectedAt ?? signal.date
        : signal.source?.publishedAt ?? signal.date;
      return parseSignalDate(value);
    };

    const matching = allIntelligence.filter(facetMatches);
    const now = new Date();
    const monthStart = new Date(now);
    monthStart.setHours(0, 0, 0, 0);
    monthStart.setDate(monthStart.getDate() - 29);
    const month = matching.filter((signal) => {
      const date = timestamp(signal);
      return date && date >= monthStart && date <= now;
    });

    if (!range) return { current: intelligence, previous: [], month, hasBaseline: false };

    const current = matching.filter((signal) => {
      const date = timestamp(signal);
      return date && date >= range.start && date <= range.end;
    });
    const previous = matching.filter((signal) => {
      const date = timestamp(signal);
      return date && date >= range.previousStart && date <= range.previousEnd;
    });

    return { current, previous, month, hasBaseline: true };
  }, [allIntelligence, dateBasis, filters, customStartDate, customEndDate, globalSearchQuery]);

  const comparisonCurrent = comparison?.current ?? intelligence;
  const comparisonPrevious = comparison?.previous ?? [];
  const hasGrowthBaseline = Boolean(comparison?.hasBaseline && comparisonPrevious.length > 0);
  const signalGrowth = growthFromCounts(intelligence.length, comparisonPrevious.length, hasGrowthBaseline);
  const periodLabel = filters.time === "Custom"
    ? "the previous matching custom period"
    : `the previous ${filters.time === "Last 7 Days" ? "7-day" : filters.time === "Last 30 Days" ? "30-day" : "90-day"} period`;

  const primaryCompany = competitors.find((competitor) => competitor.isPrimary) ?? null;
  const chartIntelligence = comparison?.month ?? [];
  const totalTrend = dailySeries(chartIntelligence, dateBasis, () => true);
  const competitorMoveTrend = dailySeries(chartIntelligence, dateBasis, isCompetitorMove);
  const opportunityTrend = dailySeries(chartIntelligence, dateBasis, isOpportunitySignal);
  const riskTrend = dailySeries(chartIntelligence, dateBasis, isStrategicRisk);

  const competitorRows = useMemo(() => {
    const counts = new Map<string, number>();
    const previousCounts = new Map<string, number>();
    intelligence.forEach((signal) => counts.set(signal.company.slug, (counts.get(signal.company.slug) ?? 0) + 1));
    comparisonPrevious.forEach((signal) => previousCounts.set(signal.company.slug, (previousCounts.get(signal.company.slug) ?? 0) + 1));
    return competitors
      .map((competitor) => {
        const signalCount = counts.get(competitor.slug) ?? 0;
        const growth = growthFromCounts(signalCount, previousCounts.get(competitor.slug) ?? 0, hasGrowthBaseline);
        return { ...competitor, signalCount, growthLabel: growth.label, growthPositive: growth.positive };
      })
      .filter((competitor) => competitor.isTracked && competitor.signalCount > 0)
      .sort((a, b) => b.signalCount - a.signalCount || a.name.localeCompare(b.name))
      .slice(0, 5);
  }, [competitors, intelligence, comparisonPrevious, hasGrowthBaseline]);

  const competitorMoveCount = intelligence.filter(isCompetitorMove).length;
  const previousCompetitorMoveCount = comparisonPrevious.filter(isCompetitorMove).length;
  const competitorMoveGrowth = growthFromCounts(competitorMoveCount, previousCompetitorMoveCount, hasGrowthBaseline);
  const opportunityCount = intelligence.filter(isOpportunitySignal).length;
  const previousOpportunityCount = comparisonPrevious.filter(isOpportunitySignal).length;
  const opportunityGrowth = growthFromCounts(opportunityCount, previousOpportunityCount, hasGrowthBaseline);
  const strategicRiskCount = intelligence.filter(isStrategicRisk).length;
  const previousStrategicRiskCount = comparisonPrevious.filter(isStrategicRisk).length;
  const strategicRiskGrowth = growthFromCounts(strategicRiskCount, previousStrategicRiskCount, hasGrowthBaseline);

  const metricCards = [
    { label: "Total signals", value: intelligence.length.toLocaleString(), detail: loading ? "Refreshing live intelligence" : `Compared with ${periodLabel}`, icon: Activity, onClick: onOpenExplorer, accent: "var(--chart-1)", trendLabel: signalGrowth.label, trendPositive: signalGrowth.positive, trendNeutral: true, sparklineValues: totalTrend },
    { label: "Competitor moves", value: competitorMoveCount.toLocaleString(), detail: "M&A, expansion, launches and partnerships", icon: Building2, accent: "var(--status-info)", trendLabel: competitorMoveGrowth.label, trendPositive: competitorMoveGrowth.positive, trendNeutral: true, meaning: "Records matched by movement tags and wording; compared with the previous period.", sparklineValues: competitorMoveTrend },
    { label: "Opportunity signals", value: opportunityCount.toLocaleString(), detail: "Growth, demand, partnerships and wins", icon: Target, accent: "var(--opportunity)", trendLabel: opportunityGrowth.label, trendPositive: opportunityGrowth.positive, meaning: "Records matched by opportunity-related tags and wording; not an AI opportunity score.", sparklineValues: opportunityTrend },
    { label: "Strategic risks", value: strategicRiskCount.toLocaleString(), detail: "Regulatory, compliance and risk-related records", icon: ShieldAlert, accent: "var(--status-high)", trendLabel: strategicRiskGrowth.label, trendPositive: strategicRiskGrowth.label ? !strategicRiskGrowth.positive : null, meaning: "Records matched by risk-related tags and wording; not an AI risk score.", sparklineValues: riskTrend },
  ];

  const chartColors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]; // Categorical hues; do not read these as status or severity.
  const lastUpdatedLabel = formatRefreshTime(lastRefreshedAt);

  const periodLabelShort = (filters.time || "Last 7 Days").replace("Last ", "");
  const topRecentSignals = recentSignals.slice(0, 4);

  return (
    <div className="min-h-full bg-[var(--background)] px-3 py-3 sm:px-4 lg:px-5">
      <div className="mx-auto max-w-[1760px] space-y-3">
        <header className="flex flex-col gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--card-shadow)] lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] text-[var(--accent)]">
              <span className={`h-2 w-2 rounded-full ${loading ? "animate-pulse bg-[var(--warning)]" : refreshError ? "bg-[var(--warning)]" : "bg-[var(--positive)]"}`} />
              Executive intelligence
            </p>
            <h1 className="mt-1 font-display text-[clamp(24px,2.3vw,34px)] font-black leading-[1.05] tracking-[-0.05em] text-[var(--text-primary)]">
              The Advantage of <span className="text-[var(--accent)]">Knowing More</span>
            </h1>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">What changed, why it matters, and where to act next.</p>
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[9px] font-extrabold text-[var(--accent-strong)]">Intelligence briefing for <span className="font-black">{primaryCompany?.name || "your primary company"}</span></p>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1">
              {TIME_FILTERS.map((time) => (
                <button
                  key={time}
                  type="button"
                  onClick={() => onTimeFilterChange(time)}
                  aria-pressed={(filters.time || "Last 7 Days") === time}
                  className={`rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold transition ${(filters.time || "Last 7 Days") === time ? "bg-[var(--accent)] text-white shadow-sm" : "text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"}`}
                >
                  {time === "Custom" ? "Custom" : time.replace("Last ", "")}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[9px] font-bold text-[var(--text-secondary)]">
              {refreshError ? <ShieldAlert className="h-3.5 w-3.5 text-[var(--warning)]" /> : <CheckCircle2 className="h-3.5 w-3.5 text-[var(--positive)]" />}
              {refreshError ? "Refresh attention" : `Updated ${lastUpdatedLabel}`}
            </span>
          </div>
        </header>

        {filters.time === "Custom" && (
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
            <label className="flex flex-col gap-1 text-[9px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              From
              <input type="date" value={customStartDate} max={customEndDate || undefined} onChange={(event) => onCustomStartDateChange(event.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
            </label>
            <label className="flex flex-col gap-1 text-[9px] font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
              To
              <input type="date" value={customEndDate} min={customStartDate || undefined} max={new Date().toISOString().slice(0, 10)} onChange={(event) => onCustomEndDateChange(event.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
            </label>
          </div>
        )}

        <IntelFilters filters={filters} setFilters={onFiltersChange} resultCount={intelligence.length} totalCount={totalSignalCount} />

        {globalSearchQuery && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/20 bg-[var(--accent-soft)] px-4 py-2.5">
            <p className="text-[11px] font-semibold text-[var(--text-primary)]">
              Search results for <strong>“{globalSearchQuery}”</strong> · {intelligence.length} matching signals
            </p>
            <button type="button" onClick={onClearSearch} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[10px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Clear search</button>
          </div>
        )}

        <section className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-[10px] font-black uppercase tracking-[0.17em] text-[var(--text-secondary)]">Executive snapshot</h2>
            <span className="text-[9px] font-medium text-[var(--text-muted)]">{intelligence.length.toLocaleString()} matching records · {trackedCompetitorCount} tracked competitors · {geographyCount} markets</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {metricCards.map((metric) => (
              <MetricCard key={metric.label} {...metric} />
            ))}
          </div>
          <p className="px-1 text-[8px] leading-relaxed text-[var(--text-muted)]">
            Opportunity and risk cards count records matched by existing tags and keywords; they are evidence indicators, not model-generated scores.
          </p>
        </section>

        <section className="space-y-3">
          <div className="min-w-0">
            <CommandCentreVisuals
              intelligence={intelligence}
              chartIntelligence={chartIntelligence}
              dateBasis={dateBasis}
              themeCounts={themeCounts}
              competitorRows={competitorRows}
              geographyCounts={geographyCounts}
              onSelectSignal={(signal) => { onSelectSignal(signal); onOpenExplorer(); }}
              onSelectCompetitor={(name) => { onSelectCompetitor(name); onOpenExplorer(); }}
              onSelectGeography={(geography) => {
                onFiltersChange({ ...filters, geography: [geography] });
                onOpenExplorer();
              }}
              onOpenExplorer={onOpenExplorer}
            />
          </div>
          <div className="min-w-0">
            <ExecutiveCopilot
              intelligence={intelligence}
              recentSignals={recentSignals}
              themeCounts={themeCounts}
              competitorRows={competitorRows}
              geographyCounts={geographyCounts}
              onSelectCompetitor={(name) => onSelectCompetitor(name)}
              onOpenExplorer={onOpenExplorer}
            />
          </div>
        </section>

        <section className="overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)]">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">What changed</p>
              <h2 className="mt-0.5 text-[16px] font-extrabold tracking-tight text-[var(--text-primary)]">Strategic intelligence</h2>
              <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">Key developments from the selected period, ranked by recency.</p>
            </div>
            <button type="button" onClick={onOpenExplorer} className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[var(--accent)] hover:underline">View all movements <ArrowRight className="h-3 w-3" /></button>
          </div>
          {topRecentSignals.length > 0 ? (
            <div className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 2xl:grid-cols-4">
              {topRecentSignals.map((signal, index) => {
                const company = competitors.find((item) => item.slug === signal.company.slug);
                const accent = chartColors[index % chartColors.length];
                const type = normalizeSignalType(signal.type, signal.category, signal.pillar) || "Signal";
                const why = signal.whyItMatters || signal.implication || signal.summary;
                return (
                  <button
                    key={signal.id}
                    type="button"
                    onClick={() => { onSelectCompetitor(signal.company.name, signal.type); onOpenExplorer(); }}
                    className="group flex min-w-0 flex-col rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    <div className="flex items-center gap-2">
                      <CompanyLogo name={signal.company.name} domain={company?.domain} logoUrl={company?.logoUrl} size={31} compact />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[10px] font-extrabold text-[var(--text-primary)]">{signal.company.name}</p>
                        <p className="text-[8px] text-[var(--text-muted)]">{formatSignalDate(signal)}</p>
                      </div>
                      <span className="max-w-[42%] truncate rounded-full px-2 py-1 text-[8px] font-black" style={{ color: accent, background: `color-mix(in srgb, ${accent} 12%, var(--surface))` }}>{type}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 min-h-[34px] text-[11px] font-extrabold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)]">{signal.title}</p>
                    <div className="mt-2 flex-1 rounded-xl px-2.5 py-2" style={{ background: `color-mix(in srgb, ${accent} 8%, var(--surface))` }}>
                      <p className="text-[8px] font-black uppercase tracking-[0.12em]" style={{ color: accent }}>Why it matters</p>
                      <p className="mt-1 line-clamp-3 text-[9px] leading-relaxed text-[var(--text-secondary)]">{why || "Open the source record to inspect its business implications."}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-5 py-8 text-center">
              <Activity className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
              <p className="mt-2 text-[11px] font-bold text-[var(--text-primary)]">No strategic movements in this view</p>
              <p className="mt-1 text-[9px] text-[var(--text-secondary)]">Broaden the date range or clear an active filter.</p>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--card-shadow)]">
          <div className="border-b border-[var(--border)] px-5 py-5 sm:px-7 sm:py-6">
            <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  <span>Command Center</span>
                  <span className="text-[var(--border-strong)]">/</span>
                  <span className="text-[var(--accent-strong)]">Intelligence Architecture</span>
                </div>
                <h2 className="mt-3 text-[25px] font-black leading-tight tracking-[-0.04em] text-[var(--text-primary)] sm:text-[30px]">Explore intelligence pillars</h2>
                <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-[var(--text-secondary)] sm:text-[13px]">A structured view of the intelligence shaping your competitive landscape.</p>
              </div>

              <div className="flex w-full flex-col gap-2 sm:flex-row xl:w-auto xl:min-w-[440px]">
                <label className="relative block min-w-0 flex-1">
                  <span className="sr-only">Search intelligence pillars</span>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    value={pillarSearch}
                    onChange={(event) => setPillarSearch(event.target.value)}
                    placeholder="Search pillars"
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated,var(--surface))] pl-10 pr-3 text-[11px] font-semibold text-[var(--text-primary)] outline-none transition placeholder:font-medium placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
                  />
                </label>
                <label className="relative block sm:w-[170px]">
                  <span className="sr-only">Filter pillar coverage</span>
                  <select
                    value={pillarCoverage}
                    onChange={(event) => setPillarCoverage(event.target.value as "all" | "connected" | "empty")}
                    className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface-elevated,var(--surface))] px-3 pr-8 text-[11px] font-semibold text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
                  >
                    <option value="all">All pillars</option>
                    <option value="connected">Connected data</option>
                    <option value="empty">No records yet</option>
                  </select>
                  <span aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">⌄</span>
                </label>
                <span className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] px-4 text-[10px] font-extrabold text-[var(--accent-strong)]">{visiblePillars.length} domains</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4 xl:gap-3.5 xl:p-7">
            {visiblePillars.map((pillar) => {
              const index = PILLARS.findIndex((item) => item.slug === pillar.slug);
              const Icon = pillar.icon;
              const color = chartColors[index % chartColors.length];
              const count = pillarCounts[pillar.slug] ?? 0;
              const tileClass = "group relative flex min-h-[186px] min-w-0 flex-col overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-[0_2px_10px_rgba(15,23,42,0.025)] transition duration-200 hover:-translate-y-1 hover:border-[var(--accent)]/35 hover:shadow-[0_14px_30px_rgba(15,23,42,0.075)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 sm:min-h-[194px] sm:p-5";
              return (
                <Link key={pillar.slug} href={pillar.href} className={tileClass}>
                  <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full opacity-0 blur-2xl transition-opacity duration-200 group-hover:opacity-100" style={{ background: color }} />
                  <div className="relative flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] border" style={{ color, borderColor: `color-mix(in srgb, ${color} 23%, var(--border))`, background: `color-mix(in srgb, ${color} 12%, var(--surface))` }}>
                      <Icon className="h-5 w-5" strokeWidth={1.8} />
                    </span>
                    <span className="text-[10px] font-extrabold tracking-[0.12em] text-[var(--text-muted)]">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="relative mt-3 text-[15px] font-extrabold leading-snug tracking-[-0.02em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-strong)] sm:text-[16px]">{pillar.name}</h3>
                  <p className="relative mt-1.5 min-h-[36px] text-[11px] leading-[1.55] text-[var(--text-secondary)]">{pillar.description}</p>
                  <div className="relative mt-auto flex items-end justify-between gap-2 border-t border-[var(--border)] pt-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[23px] font-black leading-none tracking-[-0.035em] tabular-nums text-[var(--accent-strong)]">{count.toLocaleString()}</span>
                      <span className="text-[10px] font-medium text-[var(--text-secondary)]">{count === 1 ? "record" : "records"}</span>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--accent-strong)] transition-all group-hover:translate-x-0.5 group-hover:bg-[var(--accent-soft)]">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {visiblePillars.length === 0 && (
            <div className="px-5 pb-8 pt-3 text-center">
              <p className="text-[12px] font-bold text-[var(--text-primary)]">No pillars match your search</p>
              <p className="mt-1 text-[10px] text-[var(--text-secondary)]">Try a different term or switch the coverage filter.</p>
              <button type="button" onClick={() => { setPillarSearch(""); setPillarCoverage("all"); }} className="mt-3 rounded-lg px-3 py-2 text-[10px] font-extrabold text-[var(--accent-strong)] hover:bg-[var(--accent-soft)]">Clear filters</button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] px-5 py-4 sm:px-7">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <p className="text-[9px] leading-relaxed text-[var(--text-muted)]">Counts reflect connected workspace source records; a record may support more than one pillar.</p>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-[8px] text-[var(--text-muted)]">
          <span>{sourceCount} named sources · {trackedCompetitorCount} tracked competitors · {geographyCount} markets in the current view</span>
          <span>{activeFilterCount ? `${activeFilterCount} active filters` : "All configured filters are clear"} · {periodLabelShort}</span>
        </footer>
      </div>
    </div>
  );
}
