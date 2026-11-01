"use client";

import { useEffect, useRef, type RefObject } from "react";
import { ExternalLink, X, FileText, Globe, Newspaper, Globe2, AlertCircle } from "lucide-react";
import type { IntelligenceSource, IntelligenceSourceType } from "@/lib/intelligence/types";

type Props = {
  source: IntelligenceSource;
  onClose: () => void;
  anchorRef: RefObject<HTMLButtonElement | null>;
};

const SOURCE_TYPE_CONFIG: Record<
  IntelligenceSourceType,
  { label: string; icon: React.ElementType; className: string }
> = {
  annual_report:   { label: "Annual Report",   icon: FileText,    className: "bg-[#A05AFF]/10 text-[#A05AFF]" },
  company_website: { label: "Company Website", icon: Globe,       className: "bg-[#4BCBEB]/10 text-[#4BCBEB]" },
  press_release:   { label: "Press Release",   icon: FileText,    className: "bg-[#1BCFB4]/10 text-[#1BCFB4]" },
  regulatory:      { label: "Regulatory",      icon: AlertCircle, className: "bg-[#FE9496]/10 text-[#FE9496]" },
  news:            { label: "News Article",    icon: Newspaper,   className: "bg-[#4BCBEB]/10 text-[#4BCBEB]" },
  linkedin:        { label: "LinkedIn",        icon: Globe2,      className: "bg-blue-50 text-blue-600" },
  demo:            { label: "Demo",            icon: FileText,    className: "bg-gray-100 text-gray-400" },
};

/**
 * Floating evidence popover. Positions itself relative to the anchor button.
 * Closes on Escape key or click-outside.
 */
export function SourcePopover({ source, onClose, anchorRef }: Props) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const config = SOURCE_TYPE_CONFIG[source.type] ?? SOURCE_TYPE_CONFIG.company_website;
  const Icon = config.icon;

  // Close on click-outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        anchorRef.current &&
        !anchorRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose, anchorRef]);

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      ref={popoverRef}
      className="absolute right-0 top-full mt-2 z-50 w-80 bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${config.className}`}>
              <Icon className="w-2.5 h-2.5" />
              {config.label}
            </span>
            {source.publishedAt && (
              <span className="text-[10px] font-medium text-gray-400">{source.publishedAt}</span>
            )}
          </div>
          <p className="text-[12px] font-extrabold text-gray-900 leading-snug">{source.title}</p>
        </div>
        <button
          onClick={onClose}
          className="shrink-0 w-5 h-5 flex items-center justify-center text-gray-400 hover:text-gray-700 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Evidence */}
      {source.extractedEvidence && (
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
            Extracted Evidence
          </p>
          <p className="text-[12px] font-medium text-gray-700 leading-relaxed italic">
            &ldquo;{source.extractedEvidence}&rdquo;
          </p>
        </div>
      )}

      {/* Footer */}
      {source.url && (
        <div className="px-4 py-3 flex justify-end">
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5 transition-colors"
          >
            Open Source
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
}
