"use client";

import { useMemo, useState } from "react";
import {
  Activity, Briefcase, Calendar, ExternalLink, MapPin, RefreshCw, Search,
  Sparkles, Users, ArrowUpRight,
} from "lucide-react";
import { useHiring } from "@/lib/hooks/useHiring";
import IntelligenceLoadingPanel from "@/components/ui/IntelligenceLoadingPanel";

type Props = {
  competitorId: string;
  competitorName: string;
  organizationId?: string | null;
  sourceUrl?: string;
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Date not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not provided";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function LinkedInSection({ competitorId, competitorName, organizationId, sourceUrl }: Props) {
  const { jobs, loading, refreshing, realtimeConnected, error, reload } = useHiring(competitorId, organizationId);
  const [search, setSearch] = useState("");
  const linkedInJobs = useMemo(
    () => jobs.filter(job => String(job.sourceType ?? "").toLowerCase().includes("linkedin")),
    [jobs],
  );
  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();
    const result = query
      ? linkedInJobs.filter(job =>
          [job.title, job.location, job.employmentType, job.workArrangement]
            .some(value => String(value ?? "").toLowerCase().includes(query)),
        )
      : linkedInJobs;
    return [...result].sort((a, b) =>
      new Date(b.postedAt ?? b.firstSeenAt).getTime() - new Date(a.postedAt ?? a.firstSeenAt).getTime(),
    );
  }, [linkedInJobs, search]);

  const newThisMonth = linkedInJobs.filter(job =>
    new Date(job.firstSeenAt).getTime() >= Date.now() - 30 * 24 * 60 * 60 * 1000,
  ).length;
  const latestSeen = [...linkedInJobs]
    .map(job => job.lastSeenAt)
    .filter(Boolean)
    .sort()
    .at(-1);

  if (loading) {
    return (
      <IntelligenceLoadingPanel
        title={`Synchronizing LinkedIn signals for ${competitorName}`}
        subtitle="Loading indexed roles, job locations and hiring movement."
        accent="blue"
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {(refreshing || realtimeConnected) && (
          <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-blue-50/70 px-4 py-2">
            <span className="inline-flex items-center gap-2 text-[10px] font-semibold text-blue-800">
              <span className={`h-1.5 w-1.5 rounded-full ${realtimeConnected ? "bg-emerald-500" : "bg-blue-400"}`} />
              {realtimeConnected ? "LinkedIn hiring feed is live" : "Refreshing cached roles…"}
            </span>
            {refreshing && <Activity className="h-3.5 w-3.5 animate-pulse text-blue-600" />}
          </div>
        )}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#083B70] via-[#0A66C2] to-[#2189EA] p-5 text-white sm:p-6">
          <div className="absolute -right-10 -top-12 h-44 w-44 rounded-full border border-white/15" />
          <div className="absolute -right-2 -top-4 h-28 w-28 rounded-full border border-white/15" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                <Briefcase className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-extrabold tracking-tight">LinkedIn Talent Intelligence</h3>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-300/15 px-2 py-1 text-[10px] font-bold text-emerald-100 ring-1 ring-emerald-200/25">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    Workspace connected
                  </span>
                </div>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-blue-100">
                  Hiring activity, role demand and talent signals captured for {competitorName}.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {sourceUrl && (
                <a href={sourceUrl} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold ring-1 ring-white/20 transition hover:bg-white/20">
                  Open LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <button type="button" onClick={() => void reload()}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#0A66C2] transition hover:bg-blue-50">
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-rose-800">Couldn’t load LinkedIn job records</p>
              <p className="mt-1 text-xs text-rose-700">{error}</p>
            </div>
            <button type="button" onClick={() => void reload()} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em]">Indexed roles</span>
              <Briefcase className="h-4 w-4 text-[#0A66C2]" />
            </div>
            <p className="mt-2 text-2xl font-black tabular-nums text-slate-900">{linkedInJobs.length}</p>
            <p className="mt-1 text-xs text-slate-500">LinkedIn-sourced job records</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em]">New in 30 days</span>
              <Sparkles className="h-4 w-4 text-violet-500" />
            </div>
            <p className="mt-2 text-2xl font-black tabular-nums text-slate-900">{newThisMonth}</p>
            <p className="mt-1 text-xs text-slate-500">First observed in the last month</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.14em]">Last observed</span>
              <Calendar className="h-4 w-4 text-teal-600" />
            </div>
            <p className="mt-2 text-lg font-black text-slate-900">{formatDate(latestSeen)}</p>
            <p className="mt-1 text-xs text-slate-500">Latest recorded crawl timestamp</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <h4 className="text-sm font-extrabold text-slate-900">Recent roles</h4>
            <p className="mt-1 text-xs text-slate-500">Filter indexed roles by title, location or employment type.</p>
          </div>
          <label className="flex min-w-[220px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-[#0A66C2] focus-within:ring-2 focus-within:ring-blue-100">
            <Search className="h-4 w-4 text-slate-400" />
            <input value={search} onChange={event => setSearch(event.target.value)}
              placeholder="Search roles…" className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
          </label>
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#0A66C2]">
            <Users className="h-5 w-5" />
          </div>
          <h4 className="mt-3 text-sm font-extrabold text-slate-800">
            {search ? "No roles match this search" : "No LinkedIn jobs indexed yet"}
          </h4>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            {search ? "Try a broader role title or location." : "The source is connected, but no LinkedIn-sourced job records were returned for this competitor yet."}
          </p>
          {sourceUrl && !search && (
            <a href={sourceUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0A66C2] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#084f95]">
              View LinkedIn source <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filteredJobs.map(job => (
            <article key={job.id} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0A66C2]">
                  <Briefcase className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h5 className="text-sm font-extrabold leading-snug text-slate-900 transition group-hover:text-[#0A66C2]">{job.title}</h5>
                    {job.isActive && <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">Active</span>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{job.companyName || competitorName}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {job.location && <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600"><MapPin className="h-3 w-3" />{job.location}</span>}
                    {job.workArrangement && <span className="rounded-md bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-700">{job.workArrangement.replaceAll("_", " ")}</span>}
                    {job.employmentType && <span className="rounded-md bg-violet-50 px-2 py-1 text-[10px] font-bold text-violet-700">{job.employmentType.replaceAll("_", " ")}</span>}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="text-[10px] text-slate-400">First seen {formatDate(job.firstSeenAt)}</span>
                    {job.canonicalUrl && (
                      <a href={job.canonicalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0A66C2] hover:underline">
                        View role <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
