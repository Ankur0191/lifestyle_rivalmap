/**
 * News & Developments Hub — Premium Intelligence Dashboard
 * Displays competitive developments, trends, and strategic signals.
 */

"use client";

import { useState, useMemo, useEffect } from "react";
import { fetchAllDevelopments } from "../actions";
import { fetchAllCompetitors } from "../competitors/actions";
import type { DevelopmentRow } from "@/lib/supabase/types";
import { isDigitalTechnologyDevelopment } from "@/lib/intelligence/visibility";
import {
  Newspaper, ChevronDown, ChevronUp, Search, RefreshCw,
  ExternalLink, Calendar, Globe, Tag, TrendingUp, Zap, BarChart2, AlertCircle, Filter, Activity, Target, Building2
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, CartesianGrid, Area, AreaChart
} from "recharts";
import CompanyLogo from "@/components/ui/CompanyLogo";
import RivalMapLoader from "@/components/ui/RivalMapLoader";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import { MOCK_INTELLIGENCE as MOCK_INTEL } from "@/data/mockIntelligence";
import type { Competitor } from "@/lib/competitors/types";

// Build name-keyed lookup from mock competitors as baseline fallback
const MOCK_COMP_BY_NAME = new Map<string, Competitor>();
MOCK_COMPETITORS.forEach(c => MOCK_COMP_BY_NAME.set(c.name.toLowerCase(), c));

const COLORS = ["#A05AFF", "#1BCFB4", "#F5A623", "#E91E63", "#4BCBEB", "#9C27B0", "#3F51B5", "#FF9800", "#009688"];

function fmt(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

const CATEGORY_COLOR: Record<string, string> = {
  "Strategy":      "bg-[#A05AFF]/10 text-[#A05AFF] border-[#A05AFF]/20",
  "Financial":     "bg-[#1BCFB4]/10 text-[#1BCFB4] border-[#1BCFB4]/20",
  "M&A":           "bg-[#4BCBEB]/10 text-[#4BCBEB] border-[#4BCBEB]/20",
  "Hiring":        "bg-amber-50 text-amber-700 border-amber-200",
  "Technology":    "bg-blue-50   text-blue-700   border-blue-200",
  "Expansion":     "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Governance":    "bg-purple-50 text-purple-700 border-purple-200",
  "Product":       "bg-pink-50   text-pink-700   border-pink-200",
  "Leadership":    "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Partnerships":  "bg-teal-50   text-teal-700   border-teal-200",
  "Sustainability":"bg-lime-50   text-lime-700   border-lime-200",
};

function catCls(category: string): string {
  return CATEGORY_COLOR[category] ?? "bg-slate-100 text-slate-600 border-slate-200";
}

function ImportanceDots({ score }: { score: number }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <div key={i}
          className={cn("w-2 h-2 rounded-full shadow-sm", i <= score ? "bg-gradient-to-br from-[#A05AFF] to-[#1BCFB4]" : "bg-slate-200")} />
      ))}
    </div>
  );
}

// --- Components ---

function ChartCard({ title, children, className }: { title: string, children: React.ReactNode, className?: string }) {
  return (
    <div className={cn("bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 flex flex-col", className)}>
      <h3 className="text-[14px] font-extrabold text-slate-800 mb-6 uppercase tracking-wider">{title}</h3>
      <div className="flex-1 w-full flex flex-col">
        {children}
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/50 p-4 rounded-xl shadow-2xl text-white text-[13px] z-50">
        <p className="font-extrabold mb-2 text-slate-100 uppercase tracking-wide">{label || payload[0].name}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: entry.color || entry.payload.fill || '#A05AFF' }} />
            <span className="text-slate-300 font-medium">{entry.name}:</span>
            <span className="font-bold text-white">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

type GroupedDev = {
  companyName: string;
  developments: DevelopmentRow[];
  expanded: boolean;
};

function DevTable({ devs }: { devs: DevelopmentRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left min-w-[1000px]">
        <thead>
          <tr className="bg-slate-50/50 border-b border-gray-100">
            {["Date", "Category", "Event Type", "Title", "Summary", "Geography", "Business Line", "Importance", "Confidence", "Source"].map(h => (
              <th key={h} className="py-3 px-4 text-[11px] font-black text-slate-400 uppercase tracking-widest first:pl-6 whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {devs.map(dev => (
            <tr key={dev.id} className="border-b border-gray-50 hover:bg-[#A05AFF]/[0.02] transition-colors group">
              <td className="py-3.5 pl-6 pr-4 align-top whitespace-nowrap text-[12px] font-medium text-slate-500">
                {fmt(dev.published_at)}
              </td>
              <td className="py-3.5 px-4 align-top">
                <span className={cn("text-[10px] font-black px-2 py-0.5 rounded border uppercase tracking-wider whitespace-nowrap", catCls(dev.category))}>
                  {dev.category}
                </span>
              </td>
              <td className="py-3.5 px-4 align-top">
                <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">{dev.event_type}</span>
              </td>
              <td className="py-3.5 px-4 align-top max-w-[260px]">
                <p className="text-[13px] font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#A05AFF] transition-colors">{dev.title}</p>
              </td>
              <td className="py-3.5 px-4 align-top max-w-[320px]">
                <p className="text-[12px] font-medium text-slate-600 leading-relaxed line-clamp-3">{dev.summary}</p>
                {dev.why_it_matters && (
                  <p className="text-[11px] text-[#A05AFF] font-bold mt-1.5 line-clamp-2 bg-[#A05AFF]/5 p-1.5 rounded border border-[#A05AFF]/10">
                    ↳ {dev.why_it_matters}
                  </p>
                )}
              </td>
              <td className="py-3.5 px-4 align-top text-[12px] font-medium text-slate-500 whitespace-nowrap">
                {dev.geography ?? "—"}
              </td>
              <td className="py-3.5 px-4 align-top text-[12px] font-medium text-slate-500 whitespace-nowrap">
                {dev.business_line ?? "—"}
              </td>
              <td className="py-3.5 px-4 align-top">
                <ImportanceDots score={dev.importance ?? 0} />
              </td>
              <td className="py-3.5 px-4 align-top">
                <span className="text-[12px] font-black text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">{Math.round((dev.confidence ?? 0) * 100)}%</span>
              </td>
              <td className="py-3.5 pr-6 pl-4 align-top">
                {dev.source_url ? (
                  <a href={dev.source_url} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#A05AFF] hover:text-[#8b4de3] bg-[#A05AFF]/10 hover:bg-[#A05AFF]/20 px-2 py-1 rounded-md transition-colors whitespace-nowrap">
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    {dev.source_title ? dev.source_title.slice(0, 15) + (dev.source_title.length > 15 ? "…" : "") : "Source"}
                  </a>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400">{dev.source_title ?? "—"}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CompanySection({ group, onToggle, competitorMap }: { 
  group: GroupedDev; 
  onToggle: () => void;
  competitorMap: Map<string, { domain?: string; logo_url?: string }>;
}) {
  const categories = [...new Set(group.developments.map(d => d.category))];
  
  // Resolve competitor logo data — prefer live Supabase data, then mock fallback
  const liveComp = competitorMap.get(group.companyName.toLowerCase());
  const mockComp = MOCK_COMP_BY_NAME.get(group.companyName.toLowerCase());
  const domain = liveComp?.domain ?? mockComp?.domain;
  const logoUrl = liveComp?.logo_url ?? (mockComp as any)?.logo_url;
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-4 transition-all hover:shadow-md">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-6 py-5 hover:bg-slate-50/80 transition-colors text-left"
      >
        <div className="flex items-center gap-4">
          <CompanyLogo
            name={group.companyName}
            domain={domain}
            logoUrl={logoUrl}
            size={44}
            className="shrink-0"
          />
          <div>
            <h2 className="text-[16px] font-extrabold text-slate-900 tracking-tight">{group.companyName}</h2>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-[12px] font-bold text-slate-500">
                {group.developments.length.toLocaleString()} development{group.developments.length !== 1 ? "s" : ""}
              </span>
              <span className="text-slate-300 mx-1">•</span>
              {categories.slice(0, 5).map(c => (
                <span key={c} className={cn("text-[10px] font-black px-1.5 py-0.5 rounded border uppercase tracking-wider", catCls(c))}>
                  {c}
                </span>
              ))}
              {categories.length > 5 && (
                <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                  +{categories.length - 5} MORE
                </span>
              )}
            </div>
          </div>
        </div>
        <div className={cn("p-2 rounded-full transition-colors", group.expanded ? "bg-slate-100" : "bg-transparent")}>
          {group.expanded
            ? <ChevronUp className="w-5 h-5 text-slate-600" />
            : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </div>
      </button>

      {group.expanded && (
        <div className="border-t border-gray-100 bg-white">
          <DevTable devs={group.developments} />
        </div>
      )}
    </div>
  );
}

export default function NewsPage() {
  const [allDevs, setAllDevs] = useState<DevelopmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMockFallback, setIsMockFallback] = useState(false);
  // Map of lowercased company name -> { domain, logo_url } from Supabase
  const [competitorMap, setCompetitorMap] = useState<Map<string, { domain?: string; logo_url?: string }>>(
    () => {
      const m = new Map<string, { domain?: string; logo_url?: string }>();
      MOCK_COMPETITORS.forEach(c => m.set(c.name.toLowerCase(), { domain: c.domain, logo_url: (c as any).logo_url }));
      return m;
    }
  );
  
  // Filters
  const [search, setSearch] = useState("");
  const [expandedCompanies, setExpandedCompanies] = useState<Set<string>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [timeRange, setTimeRange] = useState<string>("all"); // '7d', '30d', '90d', '1y', 'all'
  const [selectedCompany, setSelectedCompany] = useState<string>("all");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch competitors for logo resolution (non-blocking — keep going on error)
      fetchAllCompetitors(null).then(rows => {
        if (rows && rows.length > 0) {
          const m = new Map<string, { domain?: string; logo_url?: string }>();
          // Seed with mock baseline first
          MOCK_COMPETITORS.forEach(c => m.set(c.name.toLowerCase(), { domain: c.domain, logo_url: (c as any).logo_url }));
          // Override with live Supabase data
          rows.forEach((r: any) => {
            if (r.name) m.set(r.name.toLowerCase(), { domain: r.domain, logo_url: r.logo_url });
          });
          setCompetitorMap(m);
        }
      }).catch(() => {/* keep mock map */});

      // 2. Fetch developments (primary source)
      const devs = await fetchAllDevelopments();
      if (devs && devs.length > 0) {
        setAllDevs(devs.filter((development) => !isDigitalTechnologyDevelopment(development)));
        setIsMockFallback(false);
      } else {
        // Fallback: convert MOCK_INTEL to DevelopmentRow shape
        const mockDevs: DevelopmentRow[] = MOCK_INTEL.map((s, i) => ({
          id: s.id,
          company_id: s.company.slug,
          company_name: s.company.name,
          category: s.pillar ?? s.type,
          event_type: s.type,
          title: s.title,
          summary: s.summary ?? "",
          published_at: s.source?.publishedAt ?? s.date ?? new Date().toISOString(),
          geography: s.geography ?? null,
          business_line: s.businessLine ?? null,
          source_title: s.source?.name ?? "",
          source_url: "",
          source_type: "demo",
          source_reliability: 1,
          confidence: 0.9,
          importance: 3,
          why_it_matters: s.whyItMatters ?? null,
          details: {},
          created_at: s.source?.publishedAt ?? new Date().toISOString(),
          source_engine: "mock",
        }));
        setAllDevs(mockDevs.filter((development) => !isDigitalTechnologyDevelopment(development)));
        setIsMockFallback(true);
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch developments");
      // On hard error, also fall back to mock
      const mockDevs: DevelopmentRow[] = MOCK_INTEL.map(s => ({
        id: s.id,
        company_id: s.company.slug,
        company_name: s.company.name,
        category: s.pillar ?? s.type,
        event_type: s.type,
        title: s.title,
        summary: s.summary ?? "",
        published_at: s.source?.publishedAt ?? new Date().toISOString(),
        geography: s.geography ?? null,
        business_line: s.businessLine ?? null,
        source_title: s.source?.name ?? "",
        source_url: "",
        source_type: "demo",
        source_reliability: 1,
        confidence: 0.9,
        importance: 3,
        why_it_matters: s.whyItMatters ?? null,
        details: {},
        created_at: s.source?.publishedAt ?? new Date().toISOString(),
        source_engine: "mock",
      }));
      setAllDevs(mockDevs.filter((development) => !isDigitalTechnologyDevelopment(development)));
      setIsMockFallback(true);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const allCategories = useMemo(() => [...new Set(allDevs.map(d => d.category))].sort(), [allDevs]);
  const allCompanies = useMemo(() => [...new Set(allDevs.map(d => d.company_name))].sort(), [allDevs]);

  // Priority Category Ordering
  const sortedCategories = useMemo(() => {
    if (selectedCategory === "all") return allCategories;
    return [selectedCategory, ...allCategories.filter(c => c !== selectedCategory)];
  }, [allCategories, selectedCategory]);

  const filtered = useMemo<DevelopmentRow[]>(() => {
    const cutoffDates: Record<string, number> = {
      "7d": Date.now() - 7 * 86400000,
      "30d": Date.now() - 30 * 86400000,
      "90d": Date.now() - 90 * 86400000,
      "1y": Date.now() - 365 * 86400000,
      "all": 0
    };
    
    return allDevs.filter(d => {
      if (selectedCategory !== "all" && d.category !== selectedCategory) return false;
      if (selectedCompany !== "all" && d.company_name !== selectedCompany) return false;
      
      if (timeRange !== "all") {
        const dTime = new Date(d.published_at || d.created_at).getTime();
        if (dTime < cutoffDates[timeRange]) return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        return (d.title + " " + (d.summary || "") + " " + d.company_name + " " + (d.geography || "")).toLowerCase().includes(q);
      }
      return true;
    });
  }, [allDevs, search, selectedCategory, selectedCompany, timeRange]);

  // Chart Data Calculations
  const metrics = useMemo(() => {
    const compMap: Record<string, number> = {};
    const catMap: Record<string, number> = {};
    const geoMap: Record<string, number> = {};
    const typeMap: Record<string, number> = {};
    const trendMap: Record<string, number> = {};
    const mnaTrendMap: Record<string, number> = {};

    let totalMA = 0;
    let highImpact = 0;

    filtered.forEach(d => {
      const comp = d.company_name || "Unknown";
      compMap[comp] = (compMap[comp] || 0) + 1;

      const cat = d.category || "Uncategorized";
      catMap[cat] = (catMap[cat] || 0) + 1;
      
      const isMA = cat === "M&A" || (d.event_type && d.event_type.toLowerCase().includes("merger")) || (d.event_type && d.event_type.toLowerCase().includes("acquisition"));
      if (isMA) totalMA++;

      if ((d.importance || 0) >= 4) highImpact++;

      let geo = d.geography || "Unspecified";
      if (geo.includes(",")) geo = geo.split(",")[1].trim();
      geoMap[geo] = (geoMap[geo] || 0) + 1;

      const evType = d.event_type || "Other";
      typeMap[evType] = (typeMap[evType] || 0) + 1;

      const date = new Date(d.published_at || d.created_at);
      const monthKey = `${date.toLocaleString('default', { month: 'short' })} '${date.getFullYear().toString().slice(2)}`;
      trendMap[monthKey] = (trendMap[monthKey] || 0) + 1;
      
      if (isMA) {
        mnaTrendMap[monthKey] = (mnaTrendMap[monthKey] || 0) + 1;
      }
    });

    const formatPie = (map: Record<string, number>) => Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const formatBar = (map: Record<string, number>, max = 15) => Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, max);
      
    // Sort trend chronologically (rough approximation)
    const trendData = Object.entries(trendMap).map(([name, count]) => ({ name, count })).reverse();
    const mnaTrendData = Object.entries(mnaTrendMap).map(([name, count]) => ({ name, count })).reverse();

    return {
      companies: formatBar(compMap, 10),
      categories: formatPie(catMap),
      geos: formatBar(geoMap, 8),
      types: formatPie(typeMap),
      trend: trendData.length > 0 ? trendData : [{ name: "No Data", count: 0 }],
      mnaTrend: mnaTrendData.length > 0 ? mnaTrendData : [{ name: "No Data", count: 0 }],
      totalMA,
      highImpact
    };
  }, [filtered]);

  // Key Intelligence Signals (Top 2 recent high-impact)
  const keySignals = useMemo(() => {
    return [...filtered]
      .filter(d => (d.importance || 0) >= 4)
      .sort((a, b) => new Date(b.published_at || b.created_at).getTime() - new Date(a.published_at || a.created_at).getTime())
      .slice(0, 2);
  }, [filtered]);

  // Groups for Drill-down
  const groups = useMemo<GroupedDev[]>(() => {
    const map = new Map<string, DevelopmentRow[]>();
    for (const dev of filtered) {
      const key = dev.company_name ?? "Unknown";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(dev);
    }
    return [...map.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([name, devs]) => ({
        companyName: name,
        developments: devs,
        expanded: expandedCompanies.has(name),
      }));
  }, [filtered, expandedCompanies]);

  const toggleCompany = (name: string) => {
    setExpandedCompanies(prev => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  };

  const newLast7 = useMemo(() => allDevs.filter(d => new Date(d.published_at || d.created_at).getTime() > Date.now() - 7 * 86400000).length, [allDevs]);

  return (
    <div className="flex flex-col min-h-full bg-[#f8fafc]">
      {/* Global SVG Defs for Charts */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="barGradientPurple" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A05AFF" stopOpacity={1}/>
            <stop offset="100%" stopColor="#A05AFF" stopOpacity={0.6}/>
          </linearGradient>
          <linearGradient id="barGradientTeal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1BCFB4" stopOpacity={1}/>
            <stop offset="100%" stopColor="#1BCFB4" stopOpacity={0.6}/>
          </linearGradient>
          <linearGradient id="areaGradientPurple" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A05AFF" stopOpacity={0.4}/>
            <stop offset="100%" stopColor="#A05AFF" stopOpacity={0}/>
          </linearGradient>
          <filter id="shadow" x="-10%" y="-10%" width="130%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.08"/>
          </filter>
        </defs>
      </svg>

      {/* Header */}
      <div className="bg-white border-b border-slate-200/60 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 shrink-0 flex flex-col md:flex-row md:items-end justify-between gap-4 shadow-sm z-10 relative">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1BCFB4] to-[#4BCBEB] flex items-center justify-center shadow-lg shadow-[#1BCFB4]/20">
              <Newspaper className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-[28px] font-black text-slate-900 tracking-tight">News & Developments</h1>
          </div>
          <p className="text-[14px] font-semibold text-slate-500">
            Real-time strategic intelligence, M&A tracking, and market developments.
          </p>
        </div>
        <button onClick={load}
          className="flex items-center justify-center gap-2 px-5 py-2.5 border-2 border-slate-200 rounded-xl text-slate-600 hover:text-[#1BCFB4] hover:border-[#1BCFB4]/30 hover:bg-[#1BCFB4]/5 bg-white transition-all text-[13px] font-extrabold shadow-sm self-start md:self-auto">
          {loading ? <RivalMapLoader variant="inline" title="Refreshing news" /> : <RefreshCw className="w-4 h-4" />}
          Refresh Data
        </button>
      </div>

      {/* Global Filters Bar */}
      <div className="bg-white border-b border-slate-200/60 px-4 sm:px-6 lg:px-10 py-4 z-10 sticky top-0 shadow-sm flex flex-col md:flex-row items-start md:items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-[12px] font-extrabold text-slate-500 uppercase tracking-widest shrink-0">Time:</span>
          <div className="flex bg-slate-100 rounded-lg p-1 overflow-x-auto max-w-[calc(100vw-8rem)] sm:max-w-none scrollbar-hide">
            {[ {label: '7D', val: '7d'}, {label: '30D', val: '30d'}, {label: '90D', val: '90d'}, {label: '1Y', val: '1y'}, {label: 'All', val: 'all'} ].map(t => (
              <button key={t.val} onClick={() => setTimeRange(t.val)}
                className={cn("px-3 py-1 text-[12px] font-bold rounded-md transition-all", timeRange === t.val ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700")}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-6 w-px bg-slate-200 hidden md:block" />

        <div className="flex items-center gap-2">
          <span className="text-[12px] font-extrabold text-slate-500 uppercase tracking-widest">Company:</span>
          <select
            value={selectedCompany}
            onChange={e => setSelectedCompany(e.target.value)}
            className="text-[13px] font-bold border-2 border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-0 focus:border-[#1BCFB4]/50 cursor-pointer"
          >
            <option value="all">All Tracked Companies</option>
            {allCompanies.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="flex-1 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8 max-w-[1600px] mx-auto w-full">
        
        {/* Mock Fallback Banner */}
        {isMockFallback && (
          <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-[13px] font-semibold text-amber-700">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
            <span>Showing <strong>sample data</strong> — Supabase returned no developments. Connect your data source to see live intelligence.</span>
          </div>
        )}

        {/* Category Priority Row */}
        <div className="flex flex-col gap-3">
          <h3 className="text-[12px] font-extrabold text-slate-400 uppercase tracking-widest">Category Focus Priority</h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedCategory("all")}
              className={cn("px-4 py-2 rounded-xl text-[13px] font-extrabold transition-all border-2", selectedCategory === "all" ? "bg-slate-900 text-white border-slate-900 shadow-md" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300")}
            >
              All Categories
            </button>
            {sortedCategories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={cn("px-4 py-2 rounded-xl text-[13px] font-extrabold transition-all border-2 flex items-center gap-2 group", 
                  selectedCategory === cat ? "bg-slate-900 text-white border-slate-900 shadow-md" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                )}
              >
                {cat}
                {selectedCategory !== cat && (
                  <span className="opacity-0 group-hover:opacity-100 text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded transition-opacity">
                    Move to Top
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 relative overflow-hidden group lg:col-span-1 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#A05AFF]/10 to-transparent rounded-bl-full -mr-6 -mt-6 transition-transform group-hover:scale-110" />
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1 relative z-10">Total Devs</p>
            <p className="text-[32px] font-black text-[#A05AFF] leading-none tracking-tight relative z-10">{filtered.length}</p>
          </div>
          
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 relative overflow-hidden group lg:col-span-1 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#1BCFB4]/10 to-transparent rounded-bl-full -mr-6 -mt-6 transition-transform group-hover:scale-110" />
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1 relative z-10">Recent (7D)</p>
            <p className="text-[32px] font-black text-[#1BCFB4] leading-none tracking-tight relative z-10">{newLast7}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 relative overflow-hidden group lg:col-span-1 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#4BCBEB]/10 to-transparent rounded-bl-full -mr-6 -mt-6 transition-transform group-hover:scale-110" />
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1 relative z-10">M&A Events</p>
            <p className="text-[32px] font-black text-[#4BCBEB] leading-none tracking-tight relative z-10">{metrics.totalMA}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 relative overflow-hidden group lg:col-span-1 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-orange-500/10 to-transparent rounded-bl-full -mr-6 -mt-6 transition-transform group-hover:scale-110" />
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1 relative z-10">High Impact</p>
            <p className="text-[32px] font-black text-orange-500 leading-none tracking-tight relative z-10">{metrics.highImpact}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 relative overflow-hidden group lg:col-span-1 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-pink-500/10 to-transparent rounded-bl-full -mr-6 -mt-6 transition-transform group-hover:scale-110" />
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1 relative z-10">Companies</p>
            <p className="text-[32px] font-black text-pink-500 leading-none tracking-tight relative z-10">{metrics.companies.length}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-5 relative overflow-hidden group lg:col-span-1 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-slate-500/10 to-transparent rounded-bl-full -mr-6 -mt-6 transition-transform group-hover:scale-110" />
            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1 relative z-10">Categories</p>
            <p className="text-[32px] font-black text-slate-700 leading-none tracking-tight relative z-10">{metrics.categories.length}</p>
          </div>
        </div>

        {loading ? (
          <RivalMapLoader
            variant="panel"
            title="Aggregating company news"
            subtitle="Collecting source-linked developments and arranging the latest market signals."
          />
        ) : error ? (
          <div className="bg-white rounded-3xl border border-red-100 p-16 text-center shadow-xl">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <p className="text-[20px] font-black text-slate-900 mb-2">Failed to load intelligence</p>
            <p className="text-[15px] font-medium text-slate-500">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-100 p-24 text-center shadow-xl">
            <Search className="w-16 h-16 text-slate-300 mx-auto mb-6" />
            <p className="text-[22px] font-black text-slate-900">No developments available</p>
            <p className="text-[16px] font-medium text-slate-500 mt-2 max-w-md mx-auto">
              There are no developments matching your current filters. Try adjusting the category or time range.
            </p>
          </div>
        ) : (
          <>
            {/* Key Developments / Intelligence Signals */}
            {keySignals.length > 0 && (
              <div className="bg-white rounded-2xl border border-teal-100 shadow-[0_8px_30px_rgb(27,207,180,0.06)] p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-[#1BCFB4]/10 via-[#4BCBEB]/5 to-transparent rounded-bl-[100px] -mr-20 -mt-20 pointer-events-none" />
                <h2 className="text-[18px] font-black text-slate-900 mb-6 flex items-center gap-2.5 relative z-10">
                  <div className="w-8 h-8 rounded-lg bg-[#1BCFB4]/10 flex items-center justify-center">
                    <Target className="w-4 h-4 text-[#1BCFB4] fill-[#1BCFB4]/20" />
                  </div>
                  High-Impact Intelligence Signals
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
                  {keySignals.map((signal, idx) => (
                    <div key={signal.id} className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                      <div className={cn("absolute top-0 left-0 w-1.5 h-full", idx === 0 ? "bg-gradient-to-b from-[#1BCFB4] to-[#15b099]" : "bg-gradient-to-b from-[#4BCBEB] to-[#39b4d4]")} />
                      
                      <div className="flex items-center gap-3 mb-4">
                        <span className={cn("text-[10px] font-black px-2 py-0.5 rounded border uppercase tracking-wider", catCls(signal.category))}>{signal.category}</span>
                        <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1"><Calendar className="w-3 h-3" /> {fmt(signal.published_at || signal.created_at)}</span>
                        <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1"><Building2 className="w-3 h-3" /> {signal.company_name}</span>
                      </div>
                      
                      <h3 className="text-[16px] font-black text-slate-900 mb-2.5 group-hover:text-[#1BCFB4] transition-colors">{signal.title}</h3>
                      
                      <p className="text-[14px] font-medium text-slate-600 mb-5 leading-relaxed">
                        <span className="font-extrabold text-slate-900">Why it matters:</span> {signal.why_it_matters || "This represents a significant strategic maneuver that could impact competitive positioning."}
                      </p>
                      
                      <div className="space-y-3.5 border-t border-slate-200/80 pt-5">
                        <div className="flex gap-3 text-[13px] items-start">
                          <div className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0 shadow-sm", idx === 0 ? "bg-[#1BCFB4]" : "bg-[#4BCBEB]")} />
                          <p><span className="font-extrabold text-slate-800">Evidence:</span> {signal.summary}</p>
                        </div>
                        <div className="flex gap-3 text-[13px] items-start">
                          <div className="w-2 h-2 rounded-full bg-orange-500 mt-1.5 shrink-0 shadow-sm" />
                          <p><span className="font-extrabold text-slate-800">Potential impact:</span> {signal.category === 'M&A' ? "Consolidation of market share and enhanced service capabilities." : "Shift in competitive dynamics and potential disruption to existing operational models."}</p>
                        </div>
                        <div className="flex gap-3 text-[13px] items-start">
                          <div className="w-2 h-2 rounded-full bg-[#A05AFF] mt-1.5 shrink-0 shadow-sm" />
                          <p><span className="font-extrabold text-slate-800">What to monitor next:</span> Post-event integration reports, subsequent leadership changes, and competitive responses in adjacent sectors.</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Visual Sections */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              
              {/* Row 1 */}
              <ChartCard title="Development Trend" className="xl:col-span-2 min-h-[400px]">
                <ResponsiveContainer width="100%" height="100%" minHeight={280}>
                  <AreaChart data={metrics.trend} margin={{ top: 20, right: 20, left: -10, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} 
                      angle={-45} 
                      textAnchor="end" 
                      interval={0}
                    />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area 
                      type="monotone" 
                      dataKey="count" 
                      name="Developments" 
                      stroke="#A05AFF" 
                      strokeWidth={4} 
                      fillOpacity={1} 
                      fill="url(#areaGradientPurple)" 
                      dot={{ r: 5, strokeWidth: 2, fill: "#fff", stroke: "#A05AFF" }}
                      activeDot={{ r: 7, strokeWidth: 0, fill: "#A05AFF" }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Category Distribution" className="min-h-[400px]">
                <div className="flex flex-col h-full">
                  <div className="flex-1 min-h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={metrics.categories} 
                          cx="50%" cy="50%" 
                          innerRadius={70} 
                          outerRadius={95} 
                          paddingAngle={0} 
                          dataKey="value"
                          stroke="#ffffff"
                          strokeWidth={4}
                        >
                          {metrics.categories.map((_, i) => (
                            <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} style={{ filter: 'url(#shadow)' }} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-5 gap-y-3 mt-2 pb-2">
                    {metrics.categories.map((c, i) => (
                      <div key={c.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-[3px] shadow-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="text-[12px] font-bold text-slate-600">{c.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </ChartCard>

              {/* Row 2 */}
              <ChartCard title="Company Activity" className="xl:col-span-2 min-h-[400px]">
                <ResponsiveContainer width="100%" height="100%" minHeight={280}>
                  <BarChart data={metrics.companies} margin={{ top: 20, right: 20, left: -10, bottom: 80 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} 
                      angle={-45} 
                      textAnchor="end" 
                      interval={0}
                    />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(27, 207, 180, 0.04)' }} />
                    <Bar dataKey="count" name="Developments" fill="url(#barGradientTeal)" radius={[6, 6, 0, 0]} maxBarSize={45}>
                      {metrics.companies.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? 'url(#barGradientTeal)' : 'rgba(27, 207, 180, 0.4)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Event Type Mix" className="min-h-[400px]">
                <div className="flex flex-col h-full">
                  <div className="flex-1 min-h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={metrics.types} 
                          cx="50%" cy="50%" 
                          innerRadius={70} 
                          outerRadius={95} 
                          paddingAngle={0} 
                          dataKey="value"
                          stroke="#ffffff"
                          strokeWidth={4}
                        >
                          {metrics.types.map((_, i) => (
                            <Cell key={`cell-${i}`} fill={COLORS[(i+2) % COLORS.length]} style={{ filter: 'url(#shadow)' }} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-5 gap-y-3 mt-2 pb-2">
                    {metrics.types.map((t, i) => (
                      <div key={t.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-[3px] shadow-sm" style={{ backgroundColor: COLORS[(i+2) % COLORS.length] }} />
                        <span className="text-[12px] font-bold text-slate-600">{t.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </ChartCard>
            </div>
            
            {/* Row 3 Geographic Distribution */}
            <ChartCard title="Geographic Distribution" className="min-h-[450px]">
              <ResponsiveContainer width="100%" height="100%" minHeight={320}>
                <BarChart data={metrics.geos} margin={{ top: 20, right: 20, left: -10, bottom: 100 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} 
                    angle={-45} 
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(245, 166, 35, 0.04)' }} />
                  <Bar dataKey="count" name="Developments" fill="#F5A623" radius={[6, 6, 0, 0]} maxBarSize={45}>
                    {metrics.geos.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index < 3 ? '#F5A623' : 'rgba(245, 166, 35, 0.4)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Drill-down Section */}
            <div className="pt-10 mt-10 border-t-2 border-slate-200/60">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
                <div>
                  <h2 className="text-[20px] font-black text-slate-900 tracking-tight">Development Deep-Dive</h2>
                  <p className="text-[14px] font-medium text-slate-500 mt-1.5">Detailed forensic view of all intelligence developments.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 md:w-72">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search events, companies…"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 text-[13px] font-medium border-2 border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-0 focus:border-[#A05AFF]/50 transition-all shadow-sm"
                    />
                  </div>
                  <button
                    onClick={() => setExpandedCompanies(new Set(filtered.map(j => j.company_name ?? "Unknown")))}
                    className="px-4 py-2.5 text-[13px] font-extrabold text-slate-600 border-2 border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-900 bg-white shadow-sm whitespace-nowrap transition-colors"
                  >
                    Expand All
                  </button>
                  <button
                    onClick={() => setExpandedCompanies(new Set())}
                    className="px-4 py-2.5 text-[13px] font-extrabold text-slate-600 border-2 border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-900 bg-white shadow-sm whitespace-nowrap transition-colors"
                  >
                    Collapse All
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                {groups.map(group => (
                  <CompanySection
                    key={group.companyName}
                    group={group}
                    onToggle={() => toggleCompany(group.companyName)}
                    competitorMap={competitorMap}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
