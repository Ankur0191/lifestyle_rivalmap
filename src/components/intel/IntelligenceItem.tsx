"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { IntelligenceSignal } from "@/lib/types";
import {
  ChevronDown,
  ExternalLink,
  MessageSquare,
  Send,
  Building2,
  ArrowUpRight,
  Link2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPublishedDate } from "@/lib/dateFormat";
import Link from "next/link";
import CompanyLogo from "@/components/ui/CompanyLogo";
import { COMPETITOR_SLUG_MAP } from "@/data/mockCompetitors";

type SignalTheme = { accent: string; badge: string };

const THEMES: Record<string, SignalTheme> = {
  ma: { accent: "bg-blue-500", badge: "border-blue-200 bg-blue-50 text-blue-700" },
  financial: { accent: "bg-sky-500", badge: "border-sky-200 bg-sky-50 text-sky-700" },
  leadership: { accent: "bg-teal-500", badge: "border-teal-200 bg-teal-50 text-teal-700" },
  pricing: { accent: "bg-rose-500", badge: "border-rose-200 bg-rose-50 text-rose-700" },
  product: { accent: "bg-indigo-500", badge: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  hiring: { accent: "bg-emerald-500", badge: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  expansion: { accent: "bg-purple-500", badge: "border-purple-200 bg-purple-50 text-purple-700" },
  regulation: { accent: "bg-orange-500", badge: "border-orange-200 bg-orange-50 text-orange-800" },
  sustainability: { accent: "bg-lime-600", badge: "border-lime-200 bg-lime-50 text-lime-800" },
  contract: { accent: "bg-cyan-600", badge: "border-cyan-200 bg-cyan-50 text-cyan-800" },
  partnership: { accent: "bg-teal-500", badge: "border-teal-200 bg-teal-50 text-teal-700" },
  default: { accent: "bg-slate-400", badge: "border-slate-200 bg-slate-50 text-slate-600" },
};

function getTheme(type: string): SignalTheme {
  const key = type.toLowerCase().replace(/[_-]+/g, " ").trim();
  if (key.includes("acquisition") || key.includes("m&a")) return THEMES.ma;
  if (key.includes("financial")) return THEMES.financial;
  if (key.includes("pricing")) return THEMES.pricing;
  if (key.includes("leadership") || key.includes("governance") || key.includes("appointment")) return THEMES.leadership;
  if (key.includes("regulat") || key.includes("compliance")) return THEMES.regulation;
  if (key.includes("sustain")) return THEMES.sustainability;
  if (key.includes("hiring") || key.includes("recruit")) return THEMES.hiring;
  if (key.includes("product") || key.includes("technology")) return THEMES.product;
  if (key.includes("expan")) return THEMES.expansion;
  if (key.includes("contract")) return THEMES.contract;
  if (key.includes("partner")) return THEMES.partnership;
  return THEMES.default;
}

function formatLabel(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, character => character.toUpperCase());
}

function usableExternalUrl(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export default function IntelligenceItem({ item, isSelected = false, company }: { item: IntelligenceSignal; isSelected?: boolean; company?: { domain?: string | null; logoUrl?: string | null } }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDiscussionOpen, setIsDiscussionOpen] = useState(false);
  const [discussionNote, setDiscussionNote] = useState("");
  const [actionFeedback, setActionFeedback] = useState("");
  const theme = getTheme(item.type);
  const sourceUrl = usableExternalUrl(item.source?.url);
  const displayType = formatLabel(item.type);
  const pillarSlug = item.pillar.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const compData = COMPETITOR_SLUG_MAP.get(item.company.slug);
  const domain = company?.domain ?? ("domain" in (compData ?? {}) ? (compData as { domain?: string }).domain : undefined);
  const logoUrl = company?.logoUrl ?? ("logo_url" in (compData ?? {}) ? (compData as { logo_url?: string }).logo_url : undefined);

  const buildShareText = () => {
    const profileUrl = typeof window !== "undefined"
      ? `${window.location.origin}/competitors/${item.company.slug}`
      : `/competitors/${item.company.slug}`;
    return [
      `${item.company.name} · ${displayType}`,
      item.title,
      item.summary,
      item.whyItMatters ? `Why it matters: ${item.whyItMatters}` : "",
      `Published: ${item.date}`,
      `RivalMap: ${profileUrl}`,
      sourceUrl ? `Original source: ${sourceUrl}` : "",
    ].filter(Boolean).join("\n\n");
  };

  const handleSend = async () => {
    const shareData = {
      title: `${item.company.name}: ${item.title}`,
      text: [item.summary, item.whyItMatters, sourceUrl ? `Original source: ${sourceUrl}` : ""].filter(Boolean).join("\n\n"),
      url: `${window.location.origin}/competitors/${item.company.slug}`,
    };
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(shareData);
        setActionFeedback("Share sheet opened.");
        return;
      }
      await navigator.clipboard.writeText(buildShareText());
      setActionFeedback("Brief copied. Paste it into your message.");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(buildShareText());
        setActionFeedback("Brief copied. Paste it into your message.");
      } catch {
        setActionFeedback("Sharing isn’t available in this browser. Copy the original source link above.");
      }
    }
  };

  const handleCopyDiscussion = async () => {
    const note = discussionNote.trim();
    const text = [buildShareText(), note ? `Discussion note: ${note}` : ""].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setActionFeedback("Discussion brief copied to clipboard.");
    } catch {
      setActionFeedback("Clipboard access was blocked. You can select and copy the brief text.");
    }
  };

  return (
    <article
      data-intelligence-id={item.id}
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-white transition duration-200",
        isSelected
          ? "border-blue-300 bg-blue-50/40 shadow-[0_0_0_3px_rgba(59,130,246,.12)]"
          : isExpanded
            ? "border-slate-300 shadow-[0_8px_24px_rgba(15,23,42,0.07)]"
            : "border-slate-200 hover:border-slate-300 hover:shadow-[0_4px_16px_rgba(15,23,42,0.06)]"
      )}
    >
      <div className={cn("absolute inset-y-0 left-0 w-1", theme.accent)} />

      <div className="grid grid-cols-1 gap-3 py-4 pl-5 pr-4 sm:pl-6 sm:pr-5 md:grid-cols-[minmax(0,1fr)_144px] md:items-center md:gap-6">
        <div className="min-w-0">
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <CompanyLogo name={item.company.name} domain={domain} logoUrl={logoUrl} size={25} compact className="shrink-0" />
            <span className={cn("inline-flex items-center rounded-md border px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.08em]", theme.badge)}>
              {displayType}
            </span>
            {sourceUrl ? (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open original source: ${item.source?.name || item.title}`}
                title="Open original source in a new tab"
                className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                <Link2 className="h-3 w-3 shrink-0" />
                <span className="max-w-[220px] truncate">{item.source?.name || "Original source"}</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
              </a>
            ) : (
              <span
                title="No verified article URL is available for this signal"
                className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-400"
              >
                Source URL unavailable
              </span>
            )}
          </div>

          <button type="button" onClick={() => setIsExpanded(value => !value)} aria-expanded={isExpanded} className="block w-full text-left outline-offset-4">
            <h3 className="mb-1.5 text-[15px] font-bold leading-snug tracking-[-0.015em] text-slate-950 sm:text-base">{item.title}</h3>
            {item.summary && <p className="max-w-4xl text-[12px] font-medium leading-[1.65] text-slate-500 line-clamp-2">{item.summary}</p>}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 md:flex-col md:items-end md:justify-center md:border-0 md:pt-0">
          <div className="min-w-0 md:text-right">
            <div className="text-[12px] font-bold tabular-nums text-slate-700">{item.date || "Date unavailable"}</div>
            <div className="mt-1 text-[10px] font-medium text-slate-400">{item.geography || item.pillar || "Competitive intelligence"}</div>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded(value => !value)}
            aria-expanded={isExpanded}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            {isExpanded ? "Hide details" : "View details"}
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isExpanded && "rotate-180")} />
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }} className="overflow-hidden">
            <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-5 sm:px-6">
              <div className="space-y-4">
                {item.whyItMatters && (
                  <div className="rounded-r-xl border-l-[3px] border-amber-400 bg-amber-50 px-4 py-3.5">
                    <h4 className="mb-1.5 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-amber-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      Why it matters
                    </h4>
                    <p className="text-[12px] font-medium leading-6 text-slate-700">{item.whyItMatters}</p>
                  </div>
                )}

                {item.implication && <p className="text-[12px] font-medium leading-5 text-slate-600"><span className="font-bold text-slate-800">Implication:</span> {item.implication}</p>}

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 lg:grid-cols-4">
                  {item.businessLine && <div className="min-w-0"><p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-slate-400">Business line</p><p className="text-[12px] font-semibold text-slate-700">{item.businessLine}</p></div>}
                  {item.geography && <div className="min-w-0"><p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-slate-400">Geography</p><p className="text-[12px] font-semibold text-slate-700">{item.geography}</p></div>}
                  {item.pillar && <div className="min-w-0"><p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-slate-400">Pillar</p><p className="text-[12px] font-semibold text-slate-700">{formatLabel(item.pillar)}</p></div>}
                  {item.source?.publishedAt && <div className="min-w-0"><p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-slate-400">Source date</p><p className="text-[12px] font-semibold text-slate-700">{formatPublishedDate(item.source.publishedAt)}</p></div>}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {sourceUrl ? (
                    <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                      Read original source <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[11px] font-semibold text-slate-400" title="No verified article URL is available">Original source unavailable</span>
                  )}

                  <Link href={`/competitors/${item.company.slug}`} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100">
                    <Building2 className="h-3.5 w-3.5 text-blue-600" /> Company overview <ArrowUpRight className="h-3 w-3 text-slate-400" />
                  </Link>
                  <Link href={`/competitors/${item.company.slug}?pillar=${pillarSlug}`} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100">
                    Explore {displayType} <ArrowUpRight className="h-3 w-3 text-slate-400" />
                  </Link>
                  <span className="hidden h-6 w-px bg-slate-200 md:inline-block" />
                  <button type="button" onClick={() => { setIsDiscussionOpen(open => !open); setActionFeedback(""); }} aria-expanded={isDiscussionOpen} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold text-slate-500 transition hover:bg-white hover:text-slate-900">
                    <MessageSquare className="h-3.5 w-3.5" /> {isDiscussionOpen ? "Close discussion" : "Discuss"}
                  </button>
                  <button type="button" onClick={() => void handleSend()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold text-slate-500 transition hover:bg-white hover:text-slate-900">
                    <Send className="h-3.5 w-3.5" /> Send / Share
                  </button>
                </div>

                {isDiscussionOpen && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div><h4 className="text-[12px] font-extrabold text-slate-900">Discussion brief</h4><p className="mt-0.5 text-[11px] text-slate-500">Add a question or takeaway and copy it with the source citation.</p></div>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-blue-700">Draft only</span>
                    </div>
                    <textarea value={discussionNote} onChange={event => setDiscussionNote(event.target.value)} placeholder="What should the team investigate or decide next?" rows={3} className="mt-3 w-full resize-y rounded-lg border border-blue-100 bg-white px-3 py-2 text-[12px] text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] text-slate-500">Includes the title, summary, date, source URL and profile link.</p>
                      <button type="button" onClick={() => void handleCopyDiscussion()} className="rounded-lg bg-blue-600 px-3 py-2 text-[11px] font-bold text-white transition hover:bg-blue-700">Copy discussion brief</button>
                    </div>
                  </div>
                )}
                {actionFeedback && <p role="status" className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800">{actionFeedback}</p>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
