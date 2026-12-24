/**
 * Leadership & Governance Hub
 * Redirects to each competitor's Governance section.
 */

"use client";

import { useCompetitors } from "@/lib/hooks/useCompetitors";
import { Briefcase, ExternalLink, Users } from "lucide-react";
import RivalMapLoader from "@/components/ui/RivalMapLoader";
import Link from "next/link";

export default function GovernancePage() {
  const { competitors, loading } = useCompetitors();
  const tracked = competitors.filter(c => c.isTracked && !c.isPrimary);

  return (
    <div className="flex flex-col min-h-full bg-[#F0FAFB]">
      <div className="bg-white border-b border-gray-200 px-6 lg:px-10 py-6 shrink-0">
        <h1 className="text-[24px] font-extrabold text-gray-900 tracking-tight">Leadership &amp; Governance</h1>
        <p className="text-[13px] font-semibold text-gray-500 mt-1">
          Board composition, executives, and shareholders across tracked competitors.
        </p>
      </div>

      <div className="flex-1 px-6 lg:px-10 py-6">
        {loading ? (
          <RivalMapLoader
            variant="panel"
            title="Mapping governance intelligence"
            subtitle="Collecting board, executive and ownership signals across tracked competitors."
          />
        ) : tracked.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-16 text-center">
            <Briefcase className="w-8 h-8 text-gray-200 mx-auto mb-3" />
            <p className="text-[14px] font-extrabold text-gray-700">No tracked competitors</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tracked.map(c => (
              <Link
                key={c.id}
                href={`/competitors/${c.slug}#governance`}
                className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 hover:shadow-md hover:border-[#A05AFF]/30 transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 bg-[#A05AFF]/10 rounded-lg flex items-center justify-center">
                    <Users className="w-4 h-4 text-[#A05AFF]" />
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#A05AFF] transition-colors" />
                </div>
                <p className="text-[14px] font-extrabold text-gray-900 mb-1">{c.name}</p>
                <p className="text-[12px] text-gray-500 line-clamp-2">{c.description ?? "View board & executive leadership"}</p>
                <p className="text-[11px] font-bold text-[#A05AFF] mt-3 group-hover:underline">View Governance →</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
