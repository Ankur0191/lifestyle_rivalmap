"use client";

import type { Competitor } from "@/lib/competitors/types";
import type { CompetitorIntelligence } from "@/lib/intelligence/types";
import { Globe, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import RefreshButton from "./RefreshButton";
import CompanyLogo from "@/components/ui/CompanyLogo";
import { formatUpdatedAt } from "@/lib/competitors/helpers";

type Props = {
  competitor: Competitor;
  intelligence: CompetitorIntelligence;
  onRefreshSuccess: () => void;
  onExportReport: () => void;
};

function KpiCard({ label, value, sub, subColor }: { label: string; value: string; sub?: string; subColor?: string }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm shrink-0">
      <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{label}</div>
      <div className="text-[14px] font-extrabold text-gray-900">{value || "—"}</div>
      {sub && (
        <div className={cn("text-[11px] font-bold tabular-nums", subColor ?? "text-gray-500")}>{sub}</div>
      )}
    </div>
  );
}

export default function CompetitorDetailHeader({ competitor, intelligence, onRefreshSuccess, onExportReport }: Props) {
  const growthColor = (competitor.growthRaw ?? 0) > 0 ? "text-[#1BCFB4]" : (competitor.growthRaw ?? 0) < 0 ? "text-[#FE9496]" : "text-gray-400";

  return (
    <div className="bg-white border-b border-gray-200 px-6 lg:px-10 py-6 shrink-0">
      <div className="flex flex-col lg:flex-row lg:items-start gap-6">
        {/* Left — identity */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <CompanyLogo
            name={competitor.name}
            domain={competitor.domain}
            logoUrl={competitor.logo_url}
            size={64}
            className="shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-3 mb-0.5 flex-wrap">
              <h1 className="text-[26px] font-extrabold tracking-tight text-gray-900 leading-tight">
                {competitor.name}
              </h1>
              {competitor.isPrimary && (
                <span className="text-[9px] font-black text-[#A05AFF] bg-[#A05AFF]/10 px-1.5 py-0.5 rounded uppercase tracking-widest">You</span>
              )}
            </div>
            {competitor.domain && (
              <a
                href={`https://${competitor.domain}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#4BCBEB] hover:text-[#4BCBEB]/80 transition-colors mb-2"
              >
                <Globe className="w-3 h-3" />
                {competitor.domain}
              </a>
            )}
            <p className="text-[13px] font-medium text-gray-500 max-w-xl mb-3">{competitor.description}</p>
            <div className="flex flex-wrap items-center gap-2">
              {competitor.coreBusiness.map(b => (
                <span key={b} className="px-2.5 py-1 text-[11px] font-bold text-gray-600 bg-gray-100 rounded-md">{b}</span>
              ))}
              {competitor.keyMarkets.length > 0 && (
                <>
                  <span className="w-px h-4 bg-gray-200" />
                  <span className="text-[12px] font-semibold text-gray-500">
                    {competitor.keyMarkets.join(" · ")}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right — KPIs + actions */}
        <div className="flex flex-col gap-4 lg:items-end shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <KpiCard label="Revenue" value={competitor.revenue ?? "—"} />
            <KpiCard label="Employees" value={competitor.employees ?? "—"} />
            {competitor.growth && competitor.growth !== "—" && (
              <KpiCard label="Growth" value={competitor.growth} subColor={growthColor} />
            )}
            <KpiCard label="Last Updated" value={formatUpdatedAt(intelligence.updatedAt)} />
          </div>

          <div className="flex items-center gap-2">
            <RefreshButton
              competitorId={competitor.id}
              initialUpdatedAt={intelligence.updatedAt}
              onSuccess={onRefreshSuccess}
            />
            <button
              onClick={onExportReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-bold text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              Export Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
