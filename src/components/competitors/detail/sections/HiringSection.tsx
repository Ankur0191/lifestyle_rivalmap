"use client";

import { useState } from "react";
import { useHiring } from "@/lib/hooks/useHiring";
import {
  Activity, MapPin, Briefcase, Clock, Users, ExternalLink,
  TrendingUp, Inbox, RefreshCw,
} from "lucide-react";
import IntelligenceLoadingPanel from "@/components/ui/IntelligenceLoadingPanel";
import { cn } from "@/lib/utils";

type Props = {
  competitorId: string;
  competitorName: string;
  organizationId?: string | null;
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

export default function HiringSection({ competitorId, competitorName, organizationId }: Props) {
  const { jobs, summary, loading, refreshing, realtimeConnected, error, reload } = useHiring(competitorId, organizationId);
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(false);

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
    return (j.title + " " + (j.location ?? "") + " " + (j.department ?? "") + " " + (j.category ?? "")).toLowerCase().includes(q);
  });

  const visible = showAll ? filtered : filtered.slice(0, 15);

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
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {["Job Title", "Department / Category", "Location", "Type", "Posted", "Applicants", ""].map(h => (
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
                  <td className="py-3 px-4 align-middle max-w-[220px]">
                    {job.department || job.category ? (
                      <div className="flex flex-col gap-1">
                        {job.department && <span className="text-[12px] font-semibold text-gray-700">{job.department}</span>}
                        {job.category && <span className="text-[11px] text-gray-400">{job.category}</span>}
                      </div>
                    ) : <span className="text-gray-300">—</span>}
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
      {!showAll && filtered.length > 15 && (
        <div className="text-center">
          <button
            onClick={() => setShowAll(true)}
            className="px-5 py-2 text-[12px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5 transition-colors"
          >
            Show all {filtered.length} listings
          </button>
        </div>
      )}
    </div>
  );
}
