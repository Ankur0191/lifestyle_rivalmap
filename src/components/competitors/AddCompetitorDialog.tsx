"use client";

import { useState } from "react";
import { X, Globe, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { CreateCompetitorInput } from "@/lib/competitors/types";
import { normalizeUrl, addUrlToList, removeUrlFromList } from "@/lib/competitors/helpers";

type Props = {
  onAdd: (input: CreateCompetitorInput) => Promise<void>;
  onClose: () => void;
};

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
      {urls.map((url, index) => (
        <div key={url + index} className="flex items-center gap-2">
          <span className="flex-1 text-[12px] font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 truncate">{url}</span>
          <button type="button" onClick={() => onChange(removeUrlFromList(urls, index))} aria-label={`Remove ${url}`} className="text-gray-400 hover:text-red-500 transition-colors text-[18px] leading-none">&times;</button>
        </div>
      ))}
      <div className="flex gap-2">
        <input
          type="url"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && draft.trim()) {
              event.preventDefault();
              onChange(addUrlToList(urls, normalizeUrl(draft)));
              setDraft("");
            }
          }}
          placeholder={placeholder ?? "https://..."}
          className="flex-1 text-[12px] font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400"
        />
        <button
          type="button"
          onClick={() => {
            if (!draft.trim()) return;
            onChange(addUrlToList(urls, normalizeUrl(draft)));
            setDraft("");
          }}
          className="px-3 py-1.5 text-[11px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5 transition-colors"
        >
          + Add
        </button>
      </div>
    </div>
  );
}

function AddNewTab({ onAdd, onClose }: { onAdd: (input: CreateCompetitorInput) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [showSources, setShowSources] = useState(true);
  const [boardUrls, setBoardUrls] = useState<string[]>([]);
  const [execUrls, setExecUrls] = useState<string[]>([]);
  const [newsUrls, setNewsUrls] = useState<string[]>([]);
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const canSubmit = name.trim().length > 0 && domain.trim().length > 0 && !isSubmitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onAdd({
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
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not save this competitor. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-h-[min(620px,calc(100dvh-190px))] overflow-y-auto px-6 py-5 space-y-4">
      <div className="space-y-3">
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Provider / Company Name *</label>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Premium Concierge Group"
            autoFocus
            className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Primary Domain *</label>
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              value={domain}
              onChange={(event) => setDomain(event.target.value)}
              placeholder="example.com"
              className="w-full pl-9 text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400"
            />
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Description</label>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            placeholder="Brief company description..."
            className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400 resize-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Website</label>
          <input
            type="url"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            placeholder="https://example.com"
            className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50 text-gray-900 placeholder-gray-400"
          />
        </div>
      </div>

      <div className="border border-gray-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSources((value) => !value)}
          aria-expanded={showSources}
          className="w-full flex items-center justify-between px-4 py-3 text-[12px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <span>Configure Research Sources</span>
          {showSources ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>
        {showSources && (
          <div className="px-4 pb-4 space-y-5 border-t border-gray-100">
            <p className="pt-3 text-[11px] leading-relaxed text-gray-400">
              Sources are saved to the competitor profile and registered in the workspace source catalogue. The official website is added automatically.
            </p>
            <MultiUrlInput label="Governance — Board URLs" urls={boardUrls} onChange={setBoardUrls} />
            <MultiUrlInput label="Governance — Executive URLs" urls={execUrls} onChange={setExecUrls} />
            <MultiUrlInput label="News / Press URLs" urls={newsUrls} onChange={setNewsUrls} />
            <div>
              <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">LinkedIn Company URL</label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(event) => setLinkedinUrl(event.target.value)}
                placeholder="https://www.linkedin.com/company/..."
                className="w-full text-[12px] font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900 placeholder-gray-400"
              />
            </div>
          </div>
        )}
      </div>

      {submitError && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12px] font-semibold text-rose-700">
          {submitError}
        </div>
      )}

      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={!canSubmit}
        className={cn(
          "w-full py-3 text-[13px] font-bold rounded-xl transition-all flex items-center justify-center gap-2",
          canSubmit
            ? "bg-[#A05AFF] text-white hover:bg-[#A05AFF]/90 shadow-sm"
            : "bg-gray-100 text-gray-400 cursor-not-allowed"
        )}
      >
        {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving to workspace…</> : "Add Competitor"}
      </button>
    </div>
  );
}

export default function AddCompetitorDialog({ onAdd, onClose }: Props) {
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
          onClick={(event) => event.stopPropagation()}
        >
          <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[18px] font-extrabold text-gray-900 tracking-tight">Add Competitor</h2>
              <p className="text-[13px] font-medium text-gray-500 mt-0.5">
                Register a company and attach its research sources to this workspace.
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Close add competitor dialog" className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <AddNewTab onAdd={onAdd} onClose={onClose} />
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
