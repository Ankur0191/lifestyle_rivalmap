"use client";

import { useState, useEffect, useRef } from "react";
import { X, Plus, Check, Globe, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { AVAILABLE_TO_ADD, UntrackableCompetitor } from "@/data/mockCompetitors";
import type { CreateCompetitorInput } from "@/lib/competitors/types";
import { normalizeUrl, addUrlToList, removeUrlFromList } from "@/lib/competitors/helpers";

type Props = {
  onAdd: (input: CreateCompetitorInput | UntrackableCompetitor) => void;
  onClose: () => void;
};

type Tab = "browse" | "new";

function MultiUrlInput({
  label,
  urls,
  onChange,
  placeholder,
}: {
  label: string;
  urls: string[];
  onChange: (urls: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">{label}</label>
      {urls.map((url, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="flex-1 text-[12px] font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 truncate">{url}</span>
          <button onClick={() => onChange(removeUrlFromList(urls, i))} className="text-gray-400 hover:text-red-500 transition-colors text-[18px] leading-none">&times;</button>
        </div>
      ))}
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && draft.trim()) { onChange(addUrlToList(urls, normalizeUrl(draft))); setDraft(""); } }}
          placeholder={placeholder ?? "https://..."}
          className="flex-1 text-[12px] font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400"
        />
        <button
          onClick={() => { if (draft.trim()) { onChange(addUrlToList(urls, normalizeUrl(draft))); setDraft(""); } }}
          className="px-3 py-1.5 text-[11px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5 transition-colors"
        >
          + Add
        </button>
      </div>
    </div>
  );
}

function AddNewTab({ onAdd, onClose }: { onAdd: (input: CreateCompetitorInput) => void; onClose: () => void }) {
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [showScraping, setShowScraping] = useState(false);
  const [boardUrls, setBoardUrls] = useState<string[]>([]);
  const [execUrls, setExecUrls] = useState<string[]>([]);
  const [newsUrls, setNewsUrls] = useState<string[]>([]);
  const [linkedinUrl, setLinkedinUrl] = useState("");

  const canSubmit = name.trim() && domain.trim();

  const handleSubmit = () => {
    if (!canSubmit) return;
    onAdd({
      name: name.trim(),
      domain: domain.trim(),
      description: description.trim() || undefined,
      website: website.trim() ? normalizeUrl(website.trim()) : undefined,
      scrapingUrls: {
        governance: { boardUrls, executiveUrls: execUrls, shareholderUrls: [] },
        news: { newsUrls, acquisitionUrls: [], announcementUrls: [] },
        linkedin: linkedinUrl.trim() ? { companyUrl: normalizeUrl(linkedinUrl) } : undefined,
      },
    });
    onClose();
  };

  return (
    <div className="max-h-[460px] overflow-y-auto px-6 py-5 space-y-4">
      {/* Required */}
      <div className="space-y-3">
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Provider / Company Name *</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Premium Concierge Group" className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400" />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Primary Domain *</label>
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input value={domain} onChange={e => setDomain(e.target.value)} placeholder="example.com" className="w-full pl-9 text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400" />
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Description</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} placeholder="Brief company description..." className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400 resize-none" />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Website</label>
          <input value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://example.com" className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400" />
        </div>
      </div>

      {/* Scraping sources — collapsible */}
      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <button
          onClick={() => setShowScraping(v => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-[12px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <span>Configure Research Sources (optional)</span>
          {showScraping ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>
        {showScraping && (
          <div className="px-4 pb-4 space-y-5 border-t border-gray-100">
            <div className="pt-4 space-y-4">
              <MultiUrlInput label="Governance — Board URLs" urls={boardUrls} onChange={setBoardUrls} />
              <MultiUrlInput label="Governance — Executive URLs" urls={execUrls} onChange={setExecUrls} />
              <MultiUrlInput label="News URLs" urls={newsUrls} onChange={setNewsUrls} />
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">LinkedIn Company URL</label>
                <input value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/company/..." className="w-full text-[12px] font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900 placeholder-gray-400" />
              </div>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={handleSubmit}
        disabled={!canSubmit}
        className={cn(
          "w-full py-3 text-[13px] font-bold rounded-xl transition-all",
          canSubmit
            ? "bg-[#A05AFF] text-white hover:bg-[#A05AFF]/90 shadow-sm"
            : "bg-gray-100 text-gray-400 cursor-not-allowed"
        )}
      >
        Add Competitor
      </button>
    </div>
  );
}

export default function AddCompetitorDialog({ onAdd, onClose }: Props) {
  const [tab, setTab] = useState<Tab>("browse");
  const [search, setSearch] = useState("");
  const [added, setAdded] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tab === "browse") inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, tab]);

  const filtered = AVAILABLE_TO_ADD.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.description.toLowerCase().includes(search.toLowerCase()) ||
    c.coreBusiness.some(b => b.toLowerCase().includes(search.toLowerCase()))
  );

  const handleBrowseAdd = (c: UntrackableCompetitor) => {
    if (added.has(c.id)) return;
    setAdded(prev => new Set([...prev, c.id]));
    onAdd(c);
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
          <div className="px-6 pt-6 pb-4 border-b border-gray-100">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-[18px] font-extrabold text-gray-900 tracking-tight">Add Competitor</h2>
                <p className="text-[13px] font-medium text-gray-500 mt-0.5">
                  Browse the library or add a new company.
                </p>
              </div>
              <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tab bar */}
            <div className="flex border-b border-gray-100 -mb-4">
              <button
                onClick={() => setTab("browse")}
                className={cn("px-4 pb-3 text-[13px] font-bold transition-colors", tab === "browse" ? "border-b-2 border-[#A05AFF] text-[#A05AFF]" : "text-gray-500 hover:text-gray-800")}
              >
                Browse Library
              </button>
              <button
                onClick={() => setTab("new")}
                className={cn("px-4 pb-3 text-[13px] font-bold transition-colors", tab === "new" ? "border-b-2 border-[#A05AFF] text-[#A05AFF]" : "text-gray-500 hover:text-gray-800")}
              >
                + Add New
              </button>
            </div>
          </div>

          {/* Browse tab */}
          {tab === "browse" && (
            <>
              <div className="px-6 pt-4 pb-3 border-b border-gray-100">
                <div className="relative">
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Search company name, business area..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-4 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50"
                  />
                </div>
              </div>
              <div className="max-h-[380px] overflow-y-auto divide-y divide-gray-50">
                {filtered.length > 0 ? (
                  filtered.map(c => {
                    const isAdded = added.has(c.id);
                    return (
                      <div key={c.id} className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-gray-50/70 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <div className="w-7 h-7 rounded-md bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center shrink-0">
                              <span className="text-[10px] font-black text-gray-500">{c.name[0]}</span>
                            </div>
                            <span className="text-[13px] font-extrabold text-gray-900 tracking-tight">{c.name}</span>
                          </div>
                          <p className="text-[11px] font-medium text-gray-500 mb-1 pl-9">{c.description}</p>
                          <div className="flex items-center gap-1 pl-9 flex-wrap">
                            {c.coreBusiness.slice(0, 3).map(b => (
                              <span key={b} className="px-1.5 py-0.5 text-[10px] font-bold text-gray-500 bg-gray-100 rounded">{b}</span>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={() => handleBrowseAdd(c)}
                          disabled={isAdded}
                          className={cn(
                            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all shrink-0",
                            isAdded ? "bg-[#1BCFB4]/10 text-[#1BCFB4] cursor-default" : "bg-[#A05AFF] text-white hover:bg-[#A05AFF]/90 shadow-sm"
                          )}
                        >
                          {isAdded ? <><Check className="w-3.5 h-3.5" />Added</> : <><Plus className="w-3.5 h-3.5" />Add</>}
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                    <p className="text-[14px] font-extrabold text-gray-900 mb-1">No companies found</p>
                    <p className="text-[12px] font-medium text-gray-400">Try a different name, or use the &ldquo;Add New&rdquo; tab.</p>
                  </div>
                )}
              </div>
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between">
                <p className="text-[12px] font-medium text-gray-400">
                  {added.size > 0 ? `${added.size} competitor${added.size > 1 ? "s" : ""} added` : "Select companies to monitor"}
                </p>
                <button onClick={onClose} className="px-4 py-2 text-[12px] font-bold text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors">
                  Done
                </button>
              </div>
            </>
          )}

          {/* Add New tab */}
          {tab === "new" && (
            <AddNewTab onAdd={input => { onAdd(input); }} onClose={onClose} />
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
