"use client";

import { Download, Plus } from "lucide-react";

export default function CompetitorsHeader({
  onAddCompetitor,
}: {
  onAddCompetitor: () => void;
}) {
  return (
    <div className="bg-white px-6 lg:px-10 py-8 border-b border-gray-200 shrink-0">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
        <div>
          <h1 className="text-[32px] leading-tight font-extrabold tracking-tight text-gray-900 mb-2">
            Providers &amp; Competitors
          </h1>
          <p className="text-[15px] font-medium text-gray-500">
            Monitor the concierge providers, premium card networks and loyalty ecosystems shaping Aspire Lifestyles&apos; market.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-[13px] font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm">
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            id="add-competitor-btn"
            onClick={onAddCompetitor}
            className="flex items-center gap-2 px-4 py-2 bg-[#A05AFF] text-white rounded-lg text-[13px] font-bold hover:bg-[#A05AFF]/90 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Provider
          </button>
        </div>
      </div>
    </div>
  );
}
