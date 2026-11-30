/**
 * Hiring Intelligence Hub — Premium Dashboard
 * Displays hiring metrics, trends, and signals from all active job listings.
 */

"use client";

import { useState, useMemo, useEffect } from "react";
import { fetchAllHiringJobs } from "../actions";
import type { HiringJobRow } from "@/lib/supabase/types";
import {
  MapPin, ExternalLink, Search, RefreshCw,
  ChevronDown, ChevronUp, Users, Briefcase, Zap, TrendingUp, AlertCircle, BarChart2
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Area, AreaChart
} from "recharts";
import CompanyLogo from "@/components/ui/CompanyLogo";
import RivalMapLoader from "@/components/ui/RivalMapLoader";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";

const COLORS = ["#A05AFF", "#1BCFB4", "#F5A623", "#E91E63", "#4BCBEB", "#9C27B0", "#3F51B5", "#FF9800", "#009688"];

function fmt(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function Badge({ text, cls }: { text: string; cls: string }) {
  return (
    <span className={cn("text-[10px] font-black px-2 py-0.5 rounded border uppercase tracking-wider", cls)}>
      {text.replace(/_/g, " ")}
    </span>
  );
}

const WORK_CLS: Record<string, string> = {
  remote:   "bg-emerald-50 text-emerald-700 border-emerald-200",
  hybrid:   "bg-blue-50   text-blue-700   border-blue-200",
  onsite:   "bg-orange-50 text-orange-700 border-orange-200",
  on_site:  "bg-orange-50 text-orange-700 border-orange-200",
  full_time:"bg-[#A05AFF]/10 text-[#A05AFF] border-[#A05AFF]/20",
  part_time:"bg-gray-100  text-gray-600  border-gray-200",
  contract: "bg-amber-50  text-amber-700 border-amber-200",
};

// --- Heuristics ---

function getFunction(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("engineer") || t.includes("developer") || t.includes("software") || t.includes("qa") || t.includes("data") || t.includes("tech") || t.includes("architect")) return "Engineering";
  if (t.includes("design") || t.includes("ux") || t.includes("ui") || t.includes("product designer")) return "Design";
  if (t.includes("product manager") || t.includes("pm") || t.includes("head of product") || t.includes("product owner")) return "Product";
  if (t.includes("sales") || t.includes("account executive") || t.includes("ae") || t.includes("sdr") || t.includes("bdr") || t.includes("rev")) return "Sales";
  if (t.includes("market") || t.includes("growth") || t.includes("content") || t.includes("seo") || t.includes("event")) return "Marketing";
  return "Operations & Other";
}

function getSeniority(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("vp") || t.includes("vice president") || t.includes("chief") || t.includes("c-level") || t.includes("ceo") || t.includes("cto") || t.includes("cmo") || t.includes("president")) return "Executive";
  if (t.includes("director") || t.includes("head") || t.includes("manager")) return "Manager / Director";
  if (t.includes("senior") || t.includes("sr") || t.includes("lead") || t.includes("principal") || t.includes("staff")) return "Senior / Lead";
  if (t.includes("junior") || t.includes("jr") || t.includes("intern") || t.includes("associate") || t.includes("entry")) return "Junior / Entry";
  return "Mid-Level";
}

// --- Components ---

function ChartCard({ title, children, className }: { title: string, children: React.ReactNode, className?: string }) {
  return (
    <div className={cn("bg-white rounded-2xl border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 flex flex-col", className)}>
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

type GroupedJobs = {
  companyName: string;
  jobs: HiringJobRow[];
  expanded: boolean;
};

function JobsTable({ jobs }: { jobs: HiringJobRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left min-w-[1080px]">
        <thead>
          <tr className="bg-slate-50/50 border-b border-gray-100">
            {["Title", "Department / Category", "Location", "Work Arrangement", "Employment Type", "Applicants", "Posted", "First Seen", "Source", ""].map(h => (
              <th key={h} className="py-3 px-4 text-[11px] font-black text-slate-400 uppercase tracking-widest first:pl-6 whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {jobs.map(job => (
            <tr key={job.id} className="border-b border-gray-50 hover:bg-[#A05AFF]/[0.02] transition-colors group">
              <td className="py-3.5 pl-6 pr-4 align-top max-w-[280px]">
                <p className="text-[13px] font-bold text-slate-900 leading-snug group-hover:text-[#A05AFF] transition-colors">{job.title}</p>
                {job.company_name && (
                  <p className="text-[12px] font-medium text-slate-500 mt-0.5">{job.company_name}</p>
                )}
              </td>
              <td className="py-3.5 px-4 align-top max-w-[220px]">
                {job.department || job.category ? (
                  <div className="flex flex-col gap-1">
                    {job.department && <span className="text-[12px] font-semibold text-slate-700">{job.department}</span>}
                    {job.category && <span className="text-[11px] text-slate-400">{job.category}</span>}
                  </div>
                ) : <span className="text-slate-300 text-[12px]">—</span>}
              </td>
              <td className="py-3.5 px-4 align-top">
                {job.location ? (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {job.location}
                  </span>
                ) : <span className="text-slate-300 text-[12px]">—</span>}
              </td>
              <td className="py-3.5 px-4 align-top">
                {job.work_arrangement
                  ? <Badge text={job.work_arrangement} cls={WORK_CLS[job.work_arrangement.toLowerCase()] ?? "bg-slate-100 text-slate-600 border-slate-200"} />
                  : <span className="text-slate-300 text-[12px]">—</span>}
              </td>
              <td className="py-3.5 px-4 align-top">
                {job.employment_type
                  ? <Badge text={job.employment_type} cls={WORK_CLS[job.employment_type.toLowerCase()] ?? "bg-slate-100 text-slate-600 border-slate-200"} />
                  : <span className="text-slate-300 text-[12px]">—</span>}
              </td>
              <td className="py-3.5 px-4 align-top">
                {job.applicant_count != null ? (
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    {job.applicant_count.toLocaleString()}
                  </span>
                ) : <span className="text-slate-300 text-[12px]">—</span>}
              </td>
              <td className="py-3.5 px-4 align-top text-[12px] font-medium text-slate-500 whitespace-nowrap">
                {job.posted_text ?? fmt(job.posted_at)}
              </td>
              <td className="py-3.5 px-4 align-top text-[12px] font-medium text-slate-500 whitespace-nowrap">
                {fmt(job.first_seen_at)}
              </td>
              <td className="py-3.5 px-4 align-top">
                <span className="text-[11px] font-bold text-slate-400 tracking-wide">{job.source_type}</span>
              </td>
              <td className="py-3.5 pr-6 pl-2 align-top">
                {job.canonical_url && (
                  <a href={job.canonical_url} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-[#A05AFF] hover:text-[#8b4de3] bg-[#A05AFF]/10 hover:bg-[#A05AFF]/20 px-2.5 py-1 rounded-md transition-colors">
                    <ExternalLink className="w-3.5 h-3.5" />
                    View
                  </a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CompanySection({ group, onToggle }: { group: GroupedJobs; onToggle: () => void }) {
  // Look up competitor for logo — match by company name (case-insensitive)
  const competitor = MOCK_COMPETITORS.find(
    c => c.name.toLowerCase() === group.companyName.toLowerCase()
  );

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-4 transition-all hover:shadow-md">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-6 py-5 hover:bg-slate-50/80 transition-colors text-left"
      >
        <div className="flex items-center gap-4">
          <CompanyLogo
            name={group.companyName}
            domain={competitor?.domain}
            logoUrl={competitor?.logo_url}
            size={44}
            className="shrink-0"
          />
          <div>
            <h2 className="text-[16px] font-extrabold text-slate-900 tracking-tight">{group.companyName}</h2>
            <p className="text-[12px] font-semibold text-slate-500 mt-0.5">
              {group.jobs.length.toLocaleString()} active listing{group.jobs.length !== 1 ? "s" : ""}
            </p>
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
          <JobsTable jobs={group.jobs} />
        </div>
      )}
    </div>
  );
}

export default function HiringPage() {
  const [allJobs, setAllJobs] = useState<HiringJobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [expandedCompanies, setExpandedCompanies] = useState<Set<string>>(new Set());
  
  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const jobs = await fetchAllHiringJobs();
      setAllJobs(jobs || []);
    } catch (err: any) {
      setError(err.message || "Failed to fetch jobs");
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo<HiringJobRow[]>(() => {
    if (!search.trim()) return allJobs;
    const q = search.toLowerCase();
    return allJobs.filter(j =>
      (j.title + " " + (j.location ?? "") + " " + (j.company_name ?? "")).toLowerCase().includes(q)
    );
  }, [allJobs, search]);

  // KPIs
  const totalActive = filtered.length;
  const uniqueCompanies = new Set(filtered.map(j => j.company_name)).size;
  const newLast7 = filtered.filter(j => new Date(j.first_seen_at).getTime() > Date.now() - 7 * 86400000).length;
  // Hiring velocity approximation (New jobs / month based on oldest and newest job)
  const oldestJobDate = filtered.length ? Math.min(...filtered.map(j => new Date(j.first_seen_at).getTime())) : Date.now();
  const daysDiff = Math.max(1, (Date.now() - oldestJobDate) / 86400000);
  const hiringVelocity = filtered.length ? Math.round((filtered.length / daysDiff) * 30) : 0;

  // Chart Data Calculations
  const metrics = useMemo(() => {
    const compMap: Record<string, number> = {};
    const funcMap: Record<string, number> = {};
    const geoMap: Record<string, number> = {};
    const senMap: Record<string, number> = {};
    const workMap: Record<string, number> = {};
    const trendMap: Record<string, number> = {};

    filtered.forEach(job => {
      // Company
      const comp = job.company_name || "Unknown";
      compMap[comp] = (compMap[comp] || 0) + 1;

      // Function
      const func = getFunction(job.title);
      funcMap[func] = (funcMap[func] || 0) + 1;

      // Geography
      let loc = job.location || "Unspecified";
      if (loc.includes(",")) loc = loc.split(",")[1].trim(); // Simple state/country extraction
      geoMap[loc] = (geoMap[loc] || 0) + 1;

      // Seniority
      const sen = getSeniority(job.title);
      senMap[sen] = (senMap[sen] || 0) + 1;

      // Work Arrangement
      const work = job.work_arrangement ? job.work_arrangement.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()) : "Unspecified";
      workMap[work] = (workMap[work] || 0) + 1;

      // Trend (by Month)
      const date = new Date(job.first_seen_at);
      const monthKey = `${date.toLocaleString('default', { month: 'short' })} '${date.getFullYear().toString().slice(2)}`;
      trendMap[monthKey] = (trendMap[monthKey] || 0) + 1;
    });

    const formatPie = (map: Record<string, number>) => Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const formatBar = (map: Record<string, number>, max = 15) => Object.entries(map)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, max);
      
    // Sort trend chronologically 
    const trendData = Object.entries(trendMap).map(([name, jobs]) => ({ name, jobs })).reverse();

    return {
      competitors: formatBar(compMap),
      functions: formatPie(funcMap),
      geos: formatBar(geoMap, 10),
      seniority: formatPie(senMap),
      work: formatPie(workMap),
      trend: trendData.length > 0 ? trendData : [{ name: "No Data", jobs: 0 }]
    };
  }, [filtered]);

  // Groups for Drill-down
  const groups = useMemo<GroupedJobs[]>(() => {
    const map = new Map<string, HiringJobRow[]>();
    for (const job of filtered) {
      const key = job.company_name ?? "Unknown";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(job);
    }
    return [...map.entries()]
      .sort((a, b) => b[1].length - a[1].length) // Sort by volume
      .map(([name, jobs]) => ({
        companyName: name,
        jobs,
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

  // Generate dynamic hiring signal
  const topFunction = metrics.functions.length ? metrics.functions[0] : null;
  const topCompany = metrics.competitors.length ? metrics.competitors[0] : null;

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
          <linearGradient id="areaGradientTeal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1BCFB4" stopOpacity={0.4}/>
            <stop offset="100%" stopColor="#1BCFB4" stopOpacity={0}/>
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
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#A05AFF] to-[#1BCFB4] flex items-center justify-center shadow-lg shadow-[#A05AFF]/20">
              <BarChart2 className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-[28px] font-black text-slate-900 tracking-tight">Hiring Intelligence</h1>
          </div>
          <p className="text-[14px] font-semibold text-slate-500">
            Real-time competitive talent market analysis and predictive hiring signals.
          </p>
        </div>
        <button onClick={load}
          className="flex items-center justify-center gap-2 px-5 py-2.5 border-2 border-slate-200 rounded-xl text-slate-600 hover:text-[#A05AFF] hover:border-[#A05AFF]/30 hover:bg-[#A05AFF]/5 bg-white transition-all text-[13px] font-extrabold shadow-sm self-start md:self-auto">
          {loading ? <RivalMapLoader variant="inline" title="Refreshing hiring signals" /> : <RefreshCw className="w-4 h-4" />}
          Refresh Data
        </button>
      </div>

      <div className="flex-1 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8 max-w-[1600px] mx-auto w-full">
        
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 relative overflow-hidden group hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#A05AFF]/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110" />
            <p className="text-[12px] font-black text-slate-400 uppercase tracking-widest mb-2 relative z-10">Active Jobs</p>
            <div className="flex items-baseline gap-2 relative z-10">
              <p className="text-[40px] font-black text-[#A05AFF] leading-none tracking-tight">{totalActive}</p>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 relative overflow-hidden group hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#1BCFB4]/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110" />
            <p className="text-[12px] font-black text-slate-400 uppercase tracking-widest mb-2 relative z-10">New Jobs (7D)</p>
            <div className="flex items-baseline gap-3 relative z-10">
              <p className="text-[40px] font-black text-[#1BCFB4] leading-none tracking-tight">{newLast7}</p>
              <span className="text-[13px] font-extrabold text-[#1BCFB4] bg-[#1BCFB4]/10 px-2.5 py-1 rounded-md flex items-center gap-1.5 shadow-sm">
                <TrendingUp className="w-3.5 h-3.5" /> Recent
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 relative overflow-hidden group hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#4BCBEB]/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110" />
            <p className="text-[12px] font-black text-slate-400 uppercase tracking-widest mb-2 relative z-10">Hiring Velocity</p>
            <div className="flex items-baseline gap-2 relative z-10">
              <p className="text-[40px] font-black text-[#4BCBEB] leading-none tracking-tight">{hiringVelocity}</p>
              <span className="text-[14px] font-bold text-slate-500">jobs/mo</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 relative overflow-hidden group hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-orange-500/10 to-transparent rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110" />
            <p className="text-[12px] font-black text-slate-400 uppercase tracking-widest mb-2 relative z-10">Companies Tracked</p>
            <div className="flex items-baseline gap-2 relative z-10">
              <p className="text-[40px] font-black text-orange-500 leading-none tracking-tight">{uniqueCompanies}</p>
            </div>
          </div>
        </div>

        {loading ? (
          <RivalMapLoader
            variant="panel"
            title="Mapping the talent landscape"
            subtitle="Aggregating active roles, hiring patterns and workforce signals across competitors."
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
            <p className="text-[22px] font-black text-slate-900">No hiring data available</p>
            <p className="text-[16px] font-medium text-slate-500 mt-2 max-w-md mx-auto">
              There are no active job listings matching your current criteria.
            </p>
          </div>
        ) : (
          <>
            {/* Hiring Signals */}
            <div className="bg-white rounded-2xl border border-[#A05AFF]/20 shadow-[0_8px_30px_rgb(160,90,255,0.06)] p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-[#A05AFF]/10 via-[#1BCFB4]/5 to-transparent rounded-bl-[100px] -mr-20 -mt-20 pointer-events-none" />
              <h2 className="text-[18px] font-black text-slate-900 mb-6 flex items-center gap-2.5 relative z-10">
                <div className="w-8 h-8 rounded-lg bg-[#A05AFF]/10 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-[#A05AFF] fill-[#A05AFF]" />
                </div>
                Strategic Hiring Signals
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
                {/* Signal 1 */}
                {topFunction && (
                  <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-[#A05AFF] to-[#8b4de3]" />
                    <h3 className="text-[16px] font-black text-slate-900 mb-2.5">Strategic Focus on {topFunction.name}</h3>
                    <p className="text-[14px] font-medium text-slate-600 mb-5 leading-relaxed">
                      <span className="font-extrabold text-slate-900">Why it matters:</span> Sustained investment in {topFunction.name} suggests an upcoming strategic push or capability expansion that could impact the market.
                    </p>
                    <div className="space-y-3.5 border-t border-slate-200/80 pt-5">
                      <div className="flex gap-3 text-[13px]">
                        <div className="w-2 h-2 rounded-full bg-[#1BCFB4] mt-1.5 shrink-0 shadow-sm" />
                        <p><span className="font-extrabold text-slate-800">Evidence:</span> {topFunction.name} accounts for {Math.round((topFunction.value / totalActive) * 100)}% of all active job listings across tracked competitors.</p>
                      </div>
                      <div className="flex gap-3 text-[13px]">
                        <div className="w-2 h-2 rounded-full bg-[#4BCBEB] mt-1.5 shrink-0 shadow-sm" />
                        <p><span className="font-extrabold text-slate-800">Potential impact:</span> Competitors may be planning imminent product launches, scaling technical architecture, or entering new operational markets.</p>
                      </div>
                      <div className="flex gap-3 text-[13px]">
                        <div className="w-2 h-2 rounded-full bg-orange-500 mt-1.5 shrink-0 shadow-sm" />
                        <p><span className="font-extrabold text-slate-800">What to monitor next:</span> Watch for specific job descriptions detailing required technologies, strategic goals, or new geographic locations.</p>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Signal 2 */}
                {topCompany && (
                  <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-[#1BCFB4] to-[#15b099]" />
                    <h3 className="text-[16px] font-black text-slate-900 mb-2.5">Hiring Surge: {topCompany.name}</h3>
                    <p className="text-[14px] font-medium text-slate-600 mb-5 leading-relaxed">
                      <span className="font-extrabold text-slate-900">Why it matters:</span> A concentrated spike in hiring volume often precedes aggressive go-to-market strategies, product expansions, or post-fundraising acceleration.
                    </p>
                    <div className="space-y-3.5 border-t border-slate-200/80 pt-5">
                      <div className="flex gap-3 text-[13px]">
                        <div className="w-2 h-2 rounded-full bg-[#1BCFB4] mt-1.5 shrink-0 shadow-sm" />
                        <p><span className="font-extrabold text-slate-800">Evidence:</span> {topCompany.name} is currently leading the market with {topCompany.count} open active positions.</p>
                      </div>
                      <div className="flex gap-3 text-[13px]">
                        <div className="w-2 h-2 rounded-full bg-[#4BCBEB] mt-1.5 shrink-0 shadow-sm" />
                        <p><span className="font-extrabold text-slate-800">Potential impact:</span> They are likely securing critical resources to outpace competitors, address structural gaps, or scale operations rapidly.</p>
                      </div>
                      <div className="flex gap-3 text-[13px]">
                        <div className="w-2 h-2 rounded-full bg-[#A05AFF] mt-1.5 shrink-0 shadow-sm" />
                        <p><span className="font-extrabold text-slate-800">What to monitor next:</span> Analyze their new leadership and executive roles to understand long-term structural and strategic shifts.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Visual Sections */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              
              {/* Row 1 */}
              <ChartCard title="Competitor Hiring Volume" className="xl:col-span-2 min-h-[400px]">
                <ResponsiveContainer width="100%" height="100%" minHeight={280}>
                  <BarChart data={metrics.competitors} margin={{ top: 20, right: 20, left: -10, bottom: 80 }}>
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
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(160, 90, 255, 0.04)' }} />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={45}>
                      {metrics.competitors.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? 'url(#barGradientPurple)' : 'rgba(160, 90, 255, 0.4)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Function Mix" className="min-h-[400px]">
                <div className="flex flex-col h-full">
                  <div className="flex-1 min-h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={metrics.functions} 
                          cx="50%" cy="50%" 
                          innerRadius={70} 
                          outerRadius={95} 
                          paddingAngle={0} 
                          dataKey="value"
                          stroke="#ffffff"
                          strokeWidth={4}
                        >
                          {metrics.functions.map((_, i) => (
                            <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} style={{ filter: 'url(#shadow)' }} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Robust Custom Legend */}
                  <div className="flex flex-wrap justify-center gap-x-5 gap-y-3 mt-2 pb-2">
                    {metrics.functions.map((f, i) => (
                      <div key={f.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-[3px] shadow-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="text-[12px] font-bold text-slate-600">{f.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </ChartCard>

              {/* Row 2 */}
              <ChartCard title="Hiring Trend (Arrivals)" className="xl:col-span-1 min-h-[400px]">
                <ResponsiveContainer width="100%" height="100%" minHeight={280}>
                  <AreaChart data={metrics.trend} margin={{ top: 20, right: 20, left: -10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area 
                      type="monotone" 
                      dataKey="jobs" 
                      name="New Jobs" 
                      stroke="#1BCFB4" 
                      strokeWidth={4} 
                      fillOpacity={1} 
                      fill="url(#areaGradientTeal)" 
                      dot={{ r: 5, strokeWidth: 2, fill: "#fff", stroke: "#1BCFB4" }}
                      activeDot={{ r: 7, strokeWidth: 0, fill: "#1BCFB4" }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard title="Seniority Mix" className="min-h-[400px]">
                <div className="flex flex-col h-full">
                  <div className="flex-1 min-h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={metrics.seniority} 
                          cx="50%" cy="50%" 
                          innerRadius={70} 
                          outerRadius={95} 
                          paddingAngle={0} 
                          dataKey="value"
                          stroke="#ffffff"
                          strokeWidth={4}
                        >
                          {metrics.seniority.map((_, i) => (
                            <Cell key={`cell-${i}`} fill={COLORS[(i+2) % COLORS.length]} style={{ filter: 'url(#shadow)' }} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-5 gap-y-3 mt-2 pb-2">
                    {metrics.seniority.map((s, i) => (
                      <div key={s.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-[3px] shadow-sm" style={{ backgroundColor: COLORS[(i+2) % COLORS.length] }} />
                        <span className="text-[12px] font-bold text-slate-600">{s.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </ChartCard>

              <ChartCard title="Work Arrangement" className="min-h-[400px]">
                <div className="flex flex-col h-full">
                  <div className="flex-1 min-h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={metrics.work} 
                          cx="50%" cy="50%" 
                          innerRadius={70} 
                          outerRadius={95} 
                          paddingAngle={0} 
                          dataKey="value"
                          stroke="#ffffff"
                          strokeWidth={4}
                        >
                          {metrics.work.map((_, i) => (
                            <Cell key={`cell-${i}`} fill={COLORS[(i+4) % COLORS.length]} style={{ filter: 'url(#shadow)' }} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-5 gap-y-3 mt-2 pb-2">
                    {metrics.work.map((w, i) => (
                      <div key={w.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-[3px] shadow-sm" style={{ backgroundColor: COLORS[(i+4) % COLORS.length] }} />
                        <span className="text-[12px] font-bold text-slate-600">{w.name}</span>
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
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(27, 207, 180, 0.04)' }} />
                  <Bar dataKey="count" fill="url(#barGradientTeal)" radius={[6, 6, 0, 0]} maxBarSize={45}>
                    {metrics.geos.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index < 3 ? 'url(#barGradientTeal)' : 'rgba(27, 207, 180, 0.4)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Drill-down Section */}
            <div className="pt-10 mt-10 border-t-2 border-slate-200/60">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
                <div>
                  <h2 className="text-[20px] font-black text-slate-900 tracking-tight">Job Listing Drill-down</h2>
                  <p className="text-[14px] font-medium text-slate-500 mt-1.5">Detailed forensic view of all active roles across tracked companies.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 md:w-72">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search roles, locations…"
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
