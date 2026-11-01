"use client";

import { useState, useEffect, useTransition } from "react";
import {
  X, Globe, ChevronDown, ChevronUp, CheckCircle2,
  AlertCircle, BarChart3, Newspaper, Users, Link2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import RivalMapLoader from "@/components/ui/RivalMapLoader";
import { motion, AnimatePresence } from "framer-motion";
import type { Competitor, UpdateCompetitorInput, ScrapingUrls } from "@/lib/competitors/types";
import { normalizeUrl, addUrlToList, removeUrlFromList } from "@/lib/competitors/helpers";
import { fetchCompetitorSources, updateCompetitorSources, UpdateSourcesResult } from "@/app/(app)/competitors/actions";

// Client-side debug logger (dev only)
const DEBUG = process.env.NODE_ENV === "development";
function dbg(label: string, ...args: unknown[]) {
  if (DEBUG) console.log(`[EditCompetitorDialog] ${label}`, ...args);
}

type Props = {
  competitor: Competitor;
  onSave: (patch: UpdateCompetitorInput) => void;
  onClose: () => void;
};

type SourceTab = "financial" | "governance" | "news" | "linkedin";
type SaveStatus = "idle" | "saving" | "saved" | "error" | "not_in_supabase";

// Multi-URL input component
function MultiUrlInput({
  label, urls, onChange, placeholder, hint,
}: {
  label: string;
  urls: string[];
  onChange: (urls: string[]) => void;
  placeholder?: string;
  hint?: string;
}) {
  const [draft, setDraft] = useState("");
  const commit = () => {
    if (!draft.trim()) return;
    const n = normalizeUrl(draft.trim());
    dbg(`MultiUrlInput[${label}] add`, n);
    onChange(addUrlToList(urls, n));
    setDraft("");
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">{label}</label>
        {hint && <span className="text-[10px] text-gray-400 font-medium">— {hint}</span>}
      </div>
      {urls.length > 0 && (
        <div className="space-y-1.5">
          {urls.map((url, i) => (
            <div key={i} className="flex items-center gap-2 group">
              <div className="flex-1 flex items-center gap-2 text-[12px] font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 min-w-0">
                <Link2 className="w-3 h-3 text-gray-400 shrink-0" />
                <span className="truncate">{url}</span>
              </div>
              <button
                onClick={() => { dbg(`remove idx=${i}`, url); onChange(removeUrlFromList(urls, i)); }}
                className="text-gray-300 hover:text-red-500 transition-colors text-[16px] leading-none opacity-0 group-hover:opacity-100"
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          type="url"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); commit(); } }}
          placeholder={placeholder ?? "https://..."}
          className="flex-1 text-[12px] font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400 transition-all"
        />
        <button
          onClick={commit}
          disabled={!draft.trim()}
          className="px-3 py-1.5 text-[11px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          + Add
        </button>
      </div>
    </div>
  );
}

const SOURCE_TABS: { id: SourceTab; label: string; icon: React.ReactNode }[] = [
  { id: "financial",  label: "Financial",  icon: <BarChart3 className="w-3.5 h-3.5" /> },
  { id: "governance", label: "Governance", icon: <Users    className="w-3.5 h-3.5" /> },
  { id: "news",       label: "News",       icon: <Newspaper className="w-3.5 h-3.5" /> },
  { id: "linkedin",   label: "LinkedIn",   icon: <Link2    className="w-3.5 h-3.5" /> },
];

export default function EditCompetitorDialog({ competitor, onSave, onClose }: Props) {
  // Basic info
  const [name,        setName]        = useState(competitor.name);
  const [domain,      setDomain]      = useState(competitor.domain);
  const [description, setDescription] = useState(competitor.description);
  const [website,     setWebsite]     = useState(competitor.website ?? "");

  // Panel open / active tab
  const [showSources, setShowSources] = useState(false);
  const [activeTab,   setActiveTab]   = useState<SourceTab>("financial");

  // Financial
  const [irUrls,           setIrUrls]           = useState<string[]>(competitor.scrapingUrls?.financial?.irUrls ?? []);
  const [annualReportUrls, setAnnualReportUrls] = useState<string[]>(competitor.scrapingUrls?.financial?.annualReportUrls ?? []);
  const [quarterlyUrls,    setQuarterlyUrls]    = useState<string[]>(competitor.scrapingUrls?.financial?.quarterlyUrls ?? []);
  const [filingUrls,       setFilingUrls]       = useState<string[]>(competitor.scrapingUrls?.financial?.filingUrls ?? []);

  // Governance
  const [boardUrls,       setBoardUrls]       = useState<string[]>(competitor.scrapingUrls?.governance?.boardUrls ?? []);
  const [execUrls,        setExecUrls]        = useState<string[]>(competitor.scrapingUrls?.governance?.executiveUrls ?? []);
  const [shareholderUrls, setShareholderUrls] = useState<string[]>(competitor.scrapingUrls?.governance?.shareholderUrls ?? []);

  // News
  const [newsUrls,         setNewsUrls]         = useState<string[]>(competitor.scrapingUrls?.news?.newsUrls ?? []);
  const [acquisitionUrls,  setAcquisitionUrls]  = useState<string[]>(competitor.scrapingUrls?.news?.acquisitionUrls ?? []);
  const [announcementUrls, setAnnouncementUrls] = useState<string[]>(competitor.scrapingUrls?.news?.announcementUrls ?? []);

  // LinkedIn
  const [linkedinUrl,     setLinkedinUrl]     = useState(competitor.scrapingUrls?.linkedin?.companyUrl ?? "");
  const [linkedinJobsUrl, setLinkedinJobsUrl] = useState(competitor.scrapingUrls?.linkedin?.jobsUrl ?? "");

  // Supabase state
  const [fetchStatus, setFetchStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [saveStatus,  setSaveStatus]  = useState<SaveStatus>("idle");
  const [saveError,   setSaveError]   = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Fetch from Supabase when panel opens (once)
  useEffect(() => {
    if (!showSources || fetchStatus !== "idle") return;
    dbg("fetching scraping_urls from Supabase", competitor.id);
    setFetchStatus("loading");
    fetchCompetitorSources(competitor.id)
      .then(remote => {
        dbg("fetchCompetitorSources response", remote);
        if (remote) {
          setIrUrls(remote.financial?.irUrls ?? []);
          setAnnualReportUrls(remote.financial?.annualReportUrls ?? []);
          setQuarterlyUrls(remote.financial?.quarterlyUrls ?? []);
          setFilingUrls(remote.financial?.filingUrls ?? []);
          setBoardUrls(remote.governance?.boardUrls ?? []);
          setExecUrls(remote.governance?.executiveUrls ?? []);
          setShareholderUrls(remote.governance?.shareholderUrls ?? []);
          setNewsUrls(remote.news?.newsUrls ?? []);
          setAcquisitionUrls(remote.news?.acquisitionUrls ?? []);
          setAnnouncementUrls(remote.news?.announcementUrls ?? []);
          setLinkedinUrl(remote.linkedin?.companyUrl ?? "");
          setLinkedinJobsUrl(remote.linkedin?.jobsUrl ?? "");
          dbg("state hydrated from Supabase");
        } else {
          dbg("no remote data — competitor may not be in Supabase yet, using local prop values");
        }
        setFetchStatus("done");
      })
      .catch(err => {
        console.error("[EditCompetitorDialog] fetchCompetitorSources failed", err);
        setFetchStatus("error");
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSources]);

  const buildScrapingUrls = (): ScrapingUrls => ({
    financial:  { irUrls, annualReportUrls, quarterlyUrls, filingUrls },
    governance: { boardUrls, executiveUrls: execUrls, shareholderUrls },
    news:       { newsUrls, acquisitionUrls, announcementUrls },
    linkedin: {
      companyUrl: linkedinUrl.trim() ? normalizeUrl(linkedinUrl.trim()) : undefined,
      jobsUrl:    linkedinJobsUrl.trim() ? normalizeUrl(linkedinJobsUrl.trim()) : undefined,
    },
  });

  // Counts
  const financialCount  = irUrls.length + annualReportUrls.length + quarterlyUrls.length + filingUrls.length;
  const governanceCount = boardUrls.length + execUrls.length + shareholderUrls.length;
  const newsCount       = newsUrls.length + acquisitionUrls.length + announcementUrls.length;
  const linkedinCount   = (linkedinUrl ? 1 : 0) + (linkedinJobsUrl ? 1 : 0);
  const totalSources    = financialCount + governanceCount + newsCount + linkedinCount;
  const tabCounts: Record<SourceTab, number> = { financial: financialCount, governance: governanceCount, news: newsCount, linkedin: linkedinCount };

  // Save sources to Supabase
  const handleSaveSources = () => {
    const urls = buildScrapingUrls();
    dbg("handleSaveSources built ScrapingUrls", urls);
    setSaveStatus("saving");
    setSaveError(null);

    startTransition(() => {
      updateCompetitorSources(competitor.id, urls)
        .then((result: UpdateSourcesResult) => {
          if (result.ok) {
            dbg("handleSaveSources Supabase save OK");
            setSaveStatus("saved");
            setTimeout(() => setSaveStatus("idle"), 2500);
          } else if (result.reason === "not_in_supabase") {
            dbg("handleSaveSources competitor not in Supabase yet");
            setSaveStatus("not_in_supabase");
            setSaveError(result.message);
          } else {
            dbg("handleSaveSources db_error", result.message);
            setSaveStatus("error");
            setSaveError(result.message);
          }
        })
        .catch(err => {
          console.error("[EditCompetitorDialog] updateCompetitorSources rejected unexpectedly", err);
          setSaveStatus("error");
          setSaveError(err?.message ?? "Unknown error");
        });
    });
  };

  // Save everything (basic info + sources)
  const canSave = name.trim() && domain.trim();

  const handleSave = () => {
    if (!canSave) return;
    const scrapingUrls = buildScrapingUrls();
    dbg("handleSave patch", { name, domain, scrapingUrls });
    // onSave propagates to page.tsx handleEdit, which syncs to Supabase
    onSave({
      name: name.trim(),
      domain: domain.trim(),
      description: description.trim() || undefined,
      website: website.trim() ? normalizeUrl(website.trim()) : undefined,
      scrapingUrls,
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[18px] font-extrabold text-gray-900 tracking-tight">Edit Competitor</h2>
              <p className="text-[13px] font-medium text-gray-500 mt-0.5">
                Update details and scraping sources for <span className="font-bold text-gray-700">{competitor.name}</span>.
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Form */}
          <div className="max-h-[520px] overflow-y-auto px-6 py-5 space-y-4">

            {/* Basic info */}
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Company Name *</label>
              <input value={name} onChange={e => setName(e.target.value)}
                className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Primary Domain *</label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input value={domain} onChange={e => setDomain(e.target.value)}
                  className="w-full pl-9 text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Description</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2}
                className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900 resize-none" />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Website</label>
              <input value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://..."
                className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900 placeholder-gray-400" />
            </div>

            {/* Scraping Sources panel */}
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <button
                onClick={() => { const next = !showSources; dbg("toggle sources panel", next); setShowSources(next); }}
                className="w-full flex items-center justify-between px-4 py-3 text-[12px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span>Scraping Sources</span>
                  {totalSources > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-black bg-[#A05AFF] text-white rounded-full min-w-[18px] text-center">
                      {totalSources}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {fetchStatus === "loading" && <RivalMapLoader variant="inline" title="Loading source configuration" />}
                  {fetchStatus === "error"   && <AlertCircle className="w-3.5 h-3.5 text-red-400" aria-label="Failed to load from Supabase" />}
                  {showSources ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                </div>
              </button>

              {showSources && (
                <div className="border-t border-gray-100">
                  {/* Status banners */}
                  {fetchStatus === "loading" && (
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-[11px] font-semibold text-blue-600">
                      <RivalMapLoader variant="inline" title="Loading current sources" />
                      Loading current sources from Supabase…
                    </div>
                  )}
                  {fetchStatus === "error" && (
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-red-50 text-[11px] font-semibold text-red-600">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Failed to fetch from Supabase — showing local values.
                    </div>
                  )}

                  {/* Tab bar */}
                  <div className="flex border-b border-gray-100 px-4 pt-3 gap-1 overflow-x-auto">
                    {SOURCE_TABS.map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => { dbg("active tab", tab.id); setActiveTab(tab.id); }}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-[11px] font-bold transition-all whitespace-nowrap border-b-2 -mb-px",
                          activeTab === tab.id
                            ? "border-[#A05AFF] text-[#A05AFF] bg-[#A05AFF]/5"
                            : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                        )}
                      >
                        {tab.icon}
                        {tab.label}
                        {tabCounts[tab.id] > 0 && (
                          <span className={cn(
                            "px-1.5 py-0.5 text-[9px] font-black rounded-full min-w-[16px] text-center",
                            activeTab === tab.id ? "bg-[#A05AFF] text-white" : "bg-gray-200 text-gray-600"
                          )}>
                            {tabCounts[tab.id]}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Tab content */}
                  <div className="px-4 py-4 space-y-4">
                    {activeTab === "financial" && (
                      <>
                        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100 text-[11px] text-emerald-700 font-medium leading-relaxed">
                          📊 Used by the <strong>Financial Engine</strong> to fetch revenue, profitability, segments and balance sheet data.
                        </div>
                        <MultiUrlInput label="IR / Investor Relations Pages" hint="main IR homepage" urls={irUrls} onChange={u => { dbg("irUrls", u); setIrUrls(u); }} placeholder="https://company.com/investors" />
                        <MultiUrlInput label="Annual Report URLs" hint="PDF or HTML" urls={annualReportUrls} onChange={u => { dbg("annualReportUrls", u); setAnnualReportUrls(u); }} placeholder="https://company.com/annual-report-2024.pdf" />
                        <MultiUrlInput label="Quarterly Results URLs" hint="Q1/Q2/Q3/Q4 pages" urls={quarterlyUrls} onChange={u => { dbg("quarterlyUrls", u); setQuarterlyUrls(u); }} placeholder="https://company.com/q3-2024-results" />
                        <MultiUrlInput label="Filing / Regulatory URLs" hint="SEC EDGAR, regulatory body" urls={filingUrls} onChange={u => { dbg("filingUrls", u); setFilingUrls(u); }} placeholder="https://www.sec.gov/cgi-bin/..." />
                      </>
                    )}
                    {activeTab === "governance" && (
                      <>
                        <MultiUrlInput label="Board of Directors URLs" urls={boardUrls} onChange={u => { dbg("boardUrls", u); setBoardUrls(u); }} placeholder="https://company.com/board-of-directors" />
                        <MultiUrlInput label="Executive Team URLs"    urls={execUrls}  onChange={u => { dbg("execUrls", u); setExecUrls(u); }}   placeholder="https://company.com/executive-committee" />
                        <MultiUrlInput label="Shareholder URLs"       urls={shareholderUrls} onChange={u => { dbg("shareholderUrls", u); setShareholderUrls(u); }} placeholder="https://company.com/significant-shareholders" />
                      </>
                    )}
                    {activeTab === "news" && (
                      <>
                        <MultiUrlInput label="News / Press Release URLs"    urls={newsUrls}         onChange={u => { dbg("newsUrls", u); setNewsUrls(u); }}         placeholder="https://company.com/en/news" />
                        <MultiUrlInput label="Acquisitions / M&A URLs"      urls={acquisitionUrls}  onChange={u => { dbg("acquisitionUrls", u); setAcquisitionUrls(u); }}  placeholder="https://company.com/acquisitions" />
                        <MultiUrlInput label="Ad-Hoc Announcement URLs"     urls={announcementUrls} onChange={u => { dbg("announcementUrls", u); setAnnouncementUrls(u); }} placeholder="https://company.com/ad-hoc-announcements" />
                      </>
                    )}
                    {activeTab === "linkedin" && (
                      <>
                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">LinkedIn Company Page URL</label>
                          <input value={linkedinUrl} onChange={e => { dbg("linkedinUrl", e.target.value); setLinkedinUrl(e.target.value); }}
                            placeholder="https://linkedin.com/company/..."
                            className="w-full text-[12px] font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400" />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">LinkedIn Jobs Search URL</label>
                          <input value={linkedinJobsUrl} onChange={e => { dbg("linkedinJobsUrl", e.target.value); setLinkedinJobsUrl(e.target.value); }}
                            placeholder="https://linkedin.com/jobs/search/?f_C=..."
                            className="w-full text-[12px] font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400" />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Save sources button */}
                  <div className="px-4 pb-4 pt-1 space-y-2">
                    <button
                      onClick={handleSaveSources}
                      disabled={saveStatus === "saving"}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 text-[12px] font-bold rounded-lg transition-all",
                        saveStatus === "saving"
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : saveStatus === "saved"
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                          : saveStatus === "not_in_supabase"
                          ? "bg-amber-50 text-amber-600 border border-amber-200"
                          : "bg-[#A05AFF]/10 text-[#A05AFF] border border-[#A05AFF]/20 hover:bg-[#A05AFF]/15"
                      )}
                    >
                      {saveStatus === "saving"         && <><RivalMapLoader variant="inline" title="Saving sources" />Saving to Supabase…</>}
                      {saveStatus === "saved"           && <><CheckCircle2 className="w-3.5 h-3.5" />Saved to Supabase</>}
                      {saveStatus === "not_in_supabase" && <><AlertCircle className="w-3.5 h-3.5" />Not in Supabase yet</>}
                      {saveStatus === "error"           && <><AlertCircle className="w-3.5 h-3.5" />Save failed</>}
                      {saveStatus === "idle"            && <>Save Sources to Supabase</>}
                    </button>

                    {saveStatus === "not_in_supabase" && (
                      <p className="text-[11px] text-amber-600 font-medium leading-snug">
                        This competitor only exists in local mock data. Use the <strong>Add Competitor</strong> flow to create it in Supabase first, then sources can be saved.
                      </p>
                    )}
                    {saveStatus === "error" && saveError && (
                      <p className="text-[11px] text-red-500 font-medium">{saveError}</p>
                    )}
                    {DEBUG && (
                      <p className="text-[10px] text-gray-400 font-mono">
                        [DEV] fetch={fetchStatus} save={saveStatus} total={totalSources}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer buttons */}
            <div className="flex gap-3 pt-1">
              <button onClick={onClose} className="flex-1 py-3 text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!canSave}
                className={cn(
                  "flex-1 py-3 text-[13px] font-bold rounded-xl transition-all",
                  canSave ? "bg-[#A05AFF] text-white hover:bg-[#A05AFF]/90 shadow-sm" : "bg-gray-100 text-gray-400 cursor-not-allowed"
                )}
              >
                Save Changes
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
