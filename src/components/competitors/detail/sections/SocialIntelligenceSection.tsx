"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ExternalLink, MessageSquare, RefreshCw, Search, Users } from "lucide-react";
import { fetchCompetitorSocialData } from "@/app/(app)/actions";
import IntelligenceLoadingPanel from "@/components/ui/IntelligenceLoadingPanel";

type SocialData = {
  profiles: Array<Record<string, unknown>>;
  posts: Array<Record<string, unknown>>;
};

function formatDate(value: unknown) {
  if (!value) return "Date unavailable";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function usableUrl(value: unknown) {
  if (!value) return null;
  try {
    const url = new URL(String(value));
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch { return null; }
}

export default function SocialIntelligenceSection({
  competitorId,
  competitorName,
  selectedRecordId,
}: {
  competitorId: string;
  competitorName: string;
  selectedRecordId?: string | null;
}) {
  const [data, setData] = useState<SocialData>({ profiles: [], posts: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const result = await fetchCompetitorSocialData(competitorId);
      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load social intelligence.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchCompetitorSocialData(competitorId).then((result) => {
      if (!active) return;
      setData(result);
      setError(null);
    }).catch((err) => {
      if (active) setError(err instanceof Error ? err.message : "Could not load social intelligence.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [competitorId]);

  useEffect(() => {
    if (!selectedRecordId || loading) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const target = Array.from(document.querySelectorAll<HTMLElement>("[data-social-record-id]"))
          .find((element) => element.dataset.socialRecordId === selectedRecordId);
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }, [selectedRecordId, loading, data]);

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const sorted = [...data.posts].sort((a, b) =>
      new Date(String(b.published_at || b.collected_at || 0)).getTime() -
      new Date(String(a.published_at || a.collected_at || 0)).getTime()
    );
    return query ? sorted.filter((post) =>
      [post.post_text, post.author_username, post.tracked_handle, post.platform]
        .some((value) => String(value ?? "").toLowerCase().includes(query))
    ) : sorted;
  }, [data.posts, search]);

  if (loading) {
    return <IntelligenceLoadingPanel title={"Loading social intelligence for " + competitorName} subtitle="Reading workspace-scoped profiles, posts and collection records." accent="blue" />;
  }

  return (
    <div className="space-y-5">
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3"><p className="text-[11px] font-semibold text-rose-800">{error}</p><button type="button" onClick={() => void load(true)} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-[10px] font-bold text-rose-700">Retry</button></div>}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Profiles tracked</p><p className="mt-1 text-2xl font-black tabular-nums text-slate-900">{data.profiles.length}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Public posts collected</p><p className="mt-1 text-2xl font-black tabular-nums text-slate-900">{data.posts.length}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Platforms</p><p className="mt-1 text-2xl font-black tabular-nums text-slate-900">{new Set(data.profiles.map((profile) => String(profile.platform || "").toLowerCase())).size}</p></div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="text-[13px] font-extrabold text-slate-900">Tracked social profiles</h3><p className="mt-1 text-[10px] text-slate-500">Verification and account scope are preserved from the collection registry.</p></div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[8px] font-bold text-slate-500">{data.profiles.length} profiles</span>
        </div>
        {data.profiles.length ? (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {data.profiles.map((profile) => {
              const url = usableUrl(profile.profile_url);
              const verificationNotes = String(profile.verification_notes || "");
              return (
                <div key={String(profile.id)} data-social-record-id={String(profile.id)} className={"rounded-xl border p-3 " + (String(profile.id) === selectedRecordId ? "border-blue-300 bg-blue-50/70 ring-2 ring-blue-100" : "border-slate-200 bg-slate-50/60")}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-200/70 px-2 py-1 text-[8px] font-black uppercase text-slate-600">{String(profile.platform || "Social")}</span>
                    <span className="text-[8px] font-bold text-slate-400">{String(profile.verification_status || "unverified")}</span>
                  </div>
                  <p className="mt-2 text-[12px] font-extrabold text-slate-900">{String(profile.handle || "Unknown handle")}</p>
                  <p className="mt-1 text-[9px] text-slate-500">{String(profile.account_scope || "Scope not specified")} · Updated {formatDate(profile.updated_at || profile.created_at)}</p>
                  {verificationNotes && <p className="mt-2 text-[10px] leading-relaxed text-slate-500">{verificationNotes}</p>}
                  {url && <a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[9px] font-bold text-blue-700">Open profile <ExternalLink className="h-3 w-3" /></a>}
                </div>
              );
            })}
          </div>
        ) : <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-[10px] text-slate-400">No social profile is registered for this competitor.</p>}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="text-[13px] font-extrabold text-slate-900">Recent public posts</h3><p className="mt-1 text-[10px] text-slate-500">Posts captured from configured, accessible public accounts.</p></div>
          <button type="button" onClick={() => void load(true)} disabled={refreshing} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[9px] font-bold text-slate-600 disabled:opacity-50"><RefreshCw className={"h-3 w-3 " + (refreshing ? "animate-spin" : "")} /> Refresh</button>
        </div>
        <label className="relative mt-4 block max-w-md"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search posts or handles…" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-[10px] outline-none focus:border-blue-300" /></label>
        {filteredPosts.length ? (
          <div className="mt-4 space-y-2">
            {filteredPosts.map((post) => {
              const url = usableUrl(post.post_url);
              return (
                <article key={String(post.id)} data-social-record-id={String(post.id)} className={"rounded-xl border p-4 " + (String(post.id) === selectedRecordId ? "border-blue-300 bg-blue-50/70 ring-2 ring-blue-100" : "border-slate-200 bg-white")}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-blue-50 px-2 py-1 text-[8px] font-black uppercase text-blue-700">{String(post.platform || "Social")}</span>
                    <span className="text-[9px] font-extrabold text-slate-800">@{String(post.author_username || post.tracked_handle || "unknown")}</span>
                    <span className="ml-auto text-[8px] font-medium text-slate-400">{formatDate(post.published_at || post.collected_at)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-[11px] leading-[1.75] text-slate-700">{String(post.post_text || "Post content unavailable.")}</p>
                  {url && <a href={url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-[9px] font-bold text-blue-700">Open original post <ExternalLink className="h-3 w-3" /></a>}
                </article>
              );
            })}
          </div>
        ) : <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-7 text-center"><MessageSquare className="mx-auto h-5 w-5 text-slate-300" /><p className="mt-2 text-[10px] font-bold text-slate-600">No posts match this search</p><p className="mt-1 text-[9px] text-slate-400">Try a different handle, platform or keyword.</p></div>}
      </section>
    </div>
  );
}
