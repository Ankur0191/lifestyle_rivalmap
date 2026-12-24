"use client";

import { useState } from "react";
import Link from "next/link";
import { useHiring } from "@/lib/hooks/useHiring";
import {
  Activity, MapPin, Briefcase, Users, ExternalLink,
  TrendingUp, TrendingDown, Inbox, RefreshCw,
} from "lucide-react";
import IntelligenceLoadingPanel from "@/components/ui/IntelligenceLoadingPanel";
import { cn } from "@/lib/utils";

type Props = {
  competitorId: string;
  competitorName: string;
  organizationId?: string | null;
  workspaceHref: string;
};

const WORK_ARRANGEMENT_COLOR: Record<string, string> = {
  remote:   "bg-emerald-50 text-emerald-700 border-emerald-200",
  hybrid:   "bg-blue-50   text-blue-700   border-blue-200",
  onsite:   "bg-orange-50 text-orange-700 border-orange-200",
  on_site:  "bg-orange-50 text-orange-700 border-orange-200",
};

const EMPLOYMENT_TYPE_COLOR: Record<string, string> = {
  full_time:  "bg-[#A05AFF]/10 text-[#A05AFF] border-[#A05AFF]/20",
  part_time:  "bg-gray-100  text-gray-600  border-gray-200",
  contract:   "bg-amber-50  text-amber-700 border-amber-200",
  internship: "bg-teal-50   text-teal-700  border-teal-200",
};

function Badge({ label, colorClass }: { label: string; colorClass: string }) {
  return (
    <span className={cn(
      "text-[10px] font-black px-2 py-0.5 rounded border uppercase tracking-wider",
      colorClass
    )}>
      {label.replace(/_/g, " ")}
    </span>
  );
}

function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function StatCard({ icon: Icon, label, value, accent }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  accent?: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3 flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: `${accent ?? "#A05AFF"}15` }}>
        <Icon className="w-4 h-4" style={{ color: accent ?? "#A05AFF" }} strokeWidth={2.5} />
      </div>
      <div>
        <p className="text-[18px] font-extrabold text-gray-900 leading-tight">{value}</p>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{label}</p>
      </div>
    </div>
  );
}

export default function HiringSection({ competitorId, competitorName, organizationId, workspaceHref }: Props) {
  const { jobs, summary, loading, refreshing, realtimeConnected, error, reload } = useHiring(competitorId, organizationId);
  const [search, setSearch] = useState("");

  if (loading) {
    return (
      <IntelligenceLoadingPanel
        title={`Mapping hiring signals for ${competitorName}`}
        subtitle="Checking active listings, locations and role changes."
        accent="violet"
      />
    );
  }

  if (error && jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center px-6">
        <p className="text-[13px] font-extrabold text-gray-700 mb-1">Error loading hiring data</p>
        <p className="text-[12px] text-red-500 mb-4">{error}</p>
        <button onClick={reload}
          className="px-4 py-2 text-[12px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5">
          Retry
        </button>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center px-6">
        <div className="w-12 h-12 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-center mb-3">
          <Inbox className="w-5 h-5 text-gray-300" />
        </div>
        <p className="text-[13px] font-extrabold text-gray-700 mb-1">No hiring data found</p>
        <p className="text-[12px] text-gray-400 max-w-xs leading-relaxed">
          No active job listings found for {competitorName}. Hiring intelligence will appear after the next crawl.
        </p>
      </div>
    );
  }

  const filtered = jobs.filter(j => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (j.title + " " + (j.location ?? "")).toLowerCase().includes(q);
  });

  const visible = filtered.slice(0, 15);

  return (
    <div className="space-y-5">
      {(refreshing || error || realtimeConnected) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-white px-3 py-2">
          <span className="inline-flex items-center gap-2 text-[10px] font-semibold text-slate-500">
            <span className={`h-1.5 w-1.5 rounded-full ${realtimeConnected ? "bg-emerald-500" : "bg-amber-400"}`} />
            {realtimeConnected ? "Live updates connected" : refreshing ? "Refreshing cached intelligence…" : "Live connection reconnecting"}
          </span>
          {error && (
            <span role="status" className="text-[10px] font-semibold text-amber-700">
              Showing last available records. <button type="button" onClick={() => void reload()} className="underline underline-offset-2">Retry refresh</button>
            </span>
          )}
          {refreshing && !error && <Activity className="h-3.5 w-3.5 animate-pulse text-blue-500" />}
        </div>
      )}
      {/* Stats row */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard icon={Briefcase} label="Active Listings" value={summary.totalActive} accent="#A05AFF" />
          <StatCard icon={TrendingUp} label="New (7 days)" value={summary.newLast7Days} accent="#1BCFB4" />
          <StatCard icon={TrendingUp} label="New (30 days)" value={summary.newLast30Days} accent="#4BCBEB" />
          <StatCard icon={Users} label="With Applicant Data" value={jobs.filter(j => j.applicantCount != null).length} accent="#F5A623" />
        </div>
      )}

      {/* Executive workforce briefing — generated from the complete active competitor dataset. */}
      {summary && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 bg-gradient-to-r from-violet-50 via-white to-cyan-50 px-5 py-5">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-violet-700">Workforce intelligence briefing</p>
            <h3 className="mt-1 text-[20px] font-black tracking-tight text-slate-950">
              {competitorName}: {summary.totalActive.toLocaleString()} active job openings
            </h3>
            <p className="mt-1 text-[12px] font-medium text-slate-500">
              Hiring concentration, seniority mix and leadership vacancies, calculated across the complete active feed.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Detected in last 7 days</p>
              <p className="mt-1 text-[27px] font-black tabular-nums text-slate-950">{summary.newLast7Days.toLocaleString()}</p>
              <p className="mt-1 text-[11px] text-slate-500">Newly detected active listings</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Week-on-week movement</p>
              <div className="mt-1 flex items-center gap-2">
                {summary.weeklyChangePercent === null ? (
                  <span className="text-[21px] font-black text-slate-700">No baseline</span>
                ) : (
                  <>
                    {summary.weeklyChangePercent >= 0 ? <TrendingUp className="h-5 w-5 text-emerald-600" /> : <TrendingDown className="h-5 w-5 text-rose-600" />}
                    <span className={cn("text-[27px] font-black tabular-nums", summary.weeklyChangePercent >= 0 ? "text-emerald-700" : "text-rose-700")}>
                      {summary.weeklyChangePercent > 0 ? "+" : ""}{summary.weeklyChangePercent.toFixed(1)}%
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-500">{summary.newLast7Days.toLocaleString()} now vs {summary.previous7Days.toLocaleString()} in the prior 7 days</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Largest hiring location</p>
              <p className="mt-1 line-clamp-2 text-[17px] font-black leading-tight text-slate-950">{summary.topLocationCounts[0]?.location ?? "Not available"}</p>
              <p className="mt-1 text-[11px] text-slate-500">{summary.topLocationCounts[0] ? summary.topLocationCounts[0].count.toLocaleString() + " active roles" : "No location evidence"}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Most common seniority</p>
              <p className="mt-1 line-clamp-2 text-[17px] font-black leading-tight text-slate-950">{summary.dominantSeniority ?? "Not available"}</p>
              <p className="mt-1 text-[11px] text-slate-500">{summary.seniorityBreakdown[0] ? summary.seniorityBreakdown[0].count.toLocaleString() + " roles · " + summary.seniorityBreakdown[0].sharePercent.toFixed(1) + "%" : "No title evidence"}</p>
            </div>
          </div>
          <div className="grid gap-5 p-5 xl:grid-cols-[0.9fr_1.1fr]">
            <div>
              <h4 className="text-[13px] font-black uppercase tracking-wider text-slate-800">Seniority distribution</h4>
              <div className="mt-3 space-y-3">
                {summary.seniorityBreakdown.map((item) => (
                  <div key={item.level}>
                    <div className="mb-1 flex items-center justify-between gap-3 text-[11px]">
                      <span className="font-bold text-slate-700">{item.level}</span>
                      <span className="font-black tabular-nums text-slate-900">{item.count.toLocaleString()} · {item.sharePercent.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-500" style={{ width: item.sharePercent + "%" }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-5 text-slate-400">Seniority is inferred from the published job title, not an employer-provided grade.</p>
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[13px] font-black uppercase tracking-wider text-slate-800">Leadership vacancies to watch</h4>
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-black text-rose-700">{summary.leadershipRoleCount.toLocaleString()} detected</span>
              </div>
              {summary.leadershipRoles.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {summary.leadershipRoles.map((job) => (
                    <div key={job.id ?? job.title} className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[13px] font-extrabold leading-snug text-slate-950">{job.title}</p>
                          <p className="mt-1 text-[11px] font-medium text-slate-500">{job.location ?? "Location not specified"} · First detected {formatDate(job.firstSeenAt) ?? "date unavailable"}</p>
                        </div>
                        {job.canonicalUrl && (
                          <a href={job.canonicalUrl} target="_blank" rel="noreferrer" aria-label={"Open " + job.title}
                            className="shrink-0 rounded-lg border border-violet-200 bg-violet-50 p-2 text-violet-700 hover:bg-violet-100">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 rounded-xl bg-slate-50 p-4 text-[12px] text-slate-500">No director, head, vice-president or C-suite titles were detected in the active listings.</p>
              )}
            </div>
          </div>
          <div className="border-t border-amber-100 bg-amber-50/70 px-5 py-3 text-[11px] leading-5 text-amber-900">
            <span className="font-extrabold">How to read the comparison:</span> {summary.comparisonNote}
          </div>
        </section>
      )}

      {/* Top locations */}
      {summary && summary.topLocations.length > 0 && (
        <div className="bg-gray-50 rounded-xl border border-gray-200 px-4 py-3">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Top Hiring Locations</p>
          <div className="flex flex-wrap gap-2">
            {summary.topLocations.map(loc => (
              <span key={loc} className="inline-flex items-center gap-1 text-[12px] font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg px-2.5 py-1 shadow-sm">
                <MapPin className="w-3 h-3 text-gray-400" />
                {loc}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Search + last updated */}
      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="Search job titles or locations…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 text-[13px] border border-gray-200 rounded-lg px-3 py-2 bg-white text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30"
        />
        <button onClick={reload}
          className="p-2 text-gray-400 hover:text-[#A05AFF] border border-gray-200 rounded-lg hover:border-[#A05AFF]/30 bg-white transition-colors"
          title="Refresh">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Jobs table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {["Job Title", "Location", "Type", "Posted", "Applicants", ""].map(h => (
                  <th key={h} className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest first:pl-5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map(job => (
                <tr key={job.id} className="border-b border-gray-100 hover:bg-gray-50/60 transition-colors">
                  <td className="py-3 pl-5 pr-4 align-middle">
                    <span className="text-[13px] font-semibold text-gray-900 line-clamp-2 max-w-[260px] block">
                      {job.title}
                    </span>
                    {job.companyName && (
                      <span className="text-[11px] text-gray-400">{job.companyName}</span>
                    )}
                  </td>
                  <td className="py-3 px-4 align-middle">
                    {job.location ? (
                      <span className="inline-flex items-center gap-1 text-[12px] text-gray-600">
                        <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                        {job.location}
                      </span>
                    ) : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <div className="flex flex-col gap-1">
                      {job.workArrangement && (
                        <Badge
                          label={job.workArrangement}
                          colorClass={WORK_ARRANGEMENT_COLOR[job.workArrangement.toLowerCase()] ?? "bg-gray-100 text-gray-600 border-gray-200"}
                        />
                      )}
                      {job.employmentType && (
                        <Badge
                          label={job.employmentType}
                          colorClass={EMPLOYMENT_TYPE_COLOR[job.employmentType.toLowerCase()] ?? "bg-gray-100 text-gray-600 border-gray-200"}
                        />
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 align-middle text-[12px] text-gray-500">
                    {job.postedText ?? formatDate(job.postedAt) ?? formatDate(job.firstSeenAt) ?? "—"}
                  </td>
                  <td className="py-3 px-4 align-middle">
                    {job.applicantCount != null ? (
                      <span className="inline-flex items-center gap-1 text-[12px] font-bold text-gray-700">
                        <Users className="w-3 h-3 text-gray-400" />
                        {job.applicantCount.toLocaleString()}
                      </span>
                    ) : <span className="text-gray-300 text-[12px]">—</span>}
                  </td>
                  <td className="py-3 pr-4 pl-2 align-middle">
                    {job.canonicalUrl && (
                      <a href={job.canonicalUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#A05AFF] hover:text-[#A05AFF]/80 transition-colors">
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
      </div>

      {/* Show more */}
      {filtered.length > 15 && (
        <div className="text-center">
          <Link
            href={workspaceHref}
            className="px-5 py-2 text-[12px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5 transition-colors"
          >
            Show all hiring in dedicated workspace →
          </Link>
        </div>
      )}
    </div>
  );
}
