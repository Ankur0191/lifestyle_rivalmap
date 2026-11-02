"use client";

import { cn } from "@/lib/utils";
import { Competitor } from "@/data/mockCompetitors";
import { IntelligenceSignal } from "@/lib/types";
import CompetitorRowActions from "./CompetitorRowActions";
import CompanyLogo from "@/components/ui/CompanyLogo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, Building2 } from "lucide-react";

const STATUS_BADGE: Record<string, { label: string; class: string }> = {
  "tracked": { label: "Tracked", class: "bg-gray-100 text-gray-500" },
  "recently-added": { label: "New", class: "bg-[#1BCFB4]/10 text-[#1BCFB4]" },
  "paused": { label: "Paused", class: "bg-gray-100 text-gray-400" },
};

type CompetitorWithSignal = {
  competitor: Competitor;
  signal?: IntelligenceSignal;
};

type Props = {
  primary: CompetitorWithSignal;
  rows: CompetitorWithSignal[];
  followedIds: Set<string>;
  onFollow: (id: string) => void;
  onRemove: (id: string) => void;
  onEdit: (id: string) => void;
};



function PrimaryRow({ competitor, signal }: CompetitorWithSignal) {
  return (
    <div className="bg-[#A05AFF]/[0.03] border-b border-[#A05AFF]/10">
      {/* Label */}
      <div className="px-6 py-2 border-b border-[#A05AFF]/10">
        <span className="text-[9px] font-black text-[#A05AFF] uppercase tracking-[0.2em]">Primary Company</span>
      </div>
      {/* Row */}
      <div className="px-6 py-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
          <CompanyLogo
            name={competitor.name}
            domain={competitor.domain}
            logoUrl={competitor.logo_url}
            size={40}
            className="shrink-0"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-extrabold text-[#A05AFF] tracking-tight">{competitor.name}</span>
              <span className="text-[9px] font-black text-[#A05AFF] bg-[#A05AFF]/10 px-1.5 py-0.5 rounded uppercase tracking-widest">You</span>
            </div>
            <p className="text-[11px] font-medium text-gray-500">{competitor.description}</p>
          </div>
        </div>
        <div className="hidden lg:flex items-center gap-8">
          <div>
            <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Revenue</div>
            <div className="text-[13px] font-bold text-gray-800">{competitor.revenue}</div>
          </div>
          <div>
            <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Employees</div>
            <div className="text-[13px] font-bold text-gray-800">{competitor.employees}</div>
          </div>
          <div>
            <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Markets</div>
            <div className="text-[13px] font-bold text-gray-800">{competitor.keyMarkets.slice(0, 3).join(" · ")}</div>
          </div>
        </div>
        <Link
          href={`/competitors/${competitor.slug}`}
          className="ml-auto px-4 py-2 text-[12px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 bg-white rounded-lg hover:bg-[#A05AFF]/5 transition-colors"
        >
          Open Profile →
        </Link>
      </div>
    </div>
  );
}

function CompetitorRow({
  competitor,
  signal,
  isFollowing,
  onFollow,
  onRemove,
  onEdit,
}: CompetitorWithSignal & {
  isFollowing: boolean;
  onFollow: () => void;
  onRemove: () => void;
  onEdit: () => void;
}) {
  const router = useRouter();
  const badge = STATUS_BADGE[competitor.status] || STATUS_BADGE["tracked"];

  return (
    <>
      <tr
        className="border-b border-gray-100 cursor-pointer group transition-colors bg-white hover:bg-gray-50/70"
        onClick={() => router.push(`/competitors/${competitor.slug}`)}
      >
        {/* Company */}
        <td className="py-3.5 pl-6 pr-4 align-middle">
          <div className="flex items-center gap-3">
            <CompanyLogo
              name={competitor.name}
              domain={competitor.domain}
              logoUrl={competitor.logo_url}
              size={32}
              compact
              className="shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/competitors/${competitor.slug}`}
                  onClick={e => e.stopPropagation()}
                  className="text-[13px] font-extrabold text-gray-900 hover:text-[#A05AFF] transition-colors tracking-tight"
                >
                  {competitor.name}
                </Link>
                <span className={cn("text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded", badge.class)}>
                  {badge.label}
                </span>
                {competitor.providerType && competitor.providerType !== "competitor" && (
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500">
                    {competitor.providerType === "market_reference" ? "Market reference" : competitor.providerType.replace("_", " ")}
                  </span>
                )}
                {isFollowing && (
                  <Star className="w-3 h-3 text-[#A05AFF] fill-[#A05AFF]" />
                )}
              </div>
              <p className="text-[11px] font-medium text-gray-400">{competitor.coreBusiness.slice(0, 3).join(" · ")}</p>
            </div>
          </div>
        </td>

        {/* Revenue */}
        <td className="py-3.5 px-4 align-middle text-right hidden md:table-cell">
          <span className="text-[13px] font-bold text-gray-800 tabular-nums">{competitor.revenue || "—"}</span>
          {competitor.growth && competitor.growth !== "—" && (
            <span className={cn("block text-[11px] font-black tabular-nums", (competitor.growthRaw ?? 0) >= 0 ? "text-[#1BCFB4]" : "text-[#FE9496]")}>
              {competitor.growth}
            </span>
          )}
        </td>

        {/* Employees */}
        <td className="py-3.5 px-4 align-middle text-right hidden lg:table-cell">
          <span className="text-[12px] font-semibold text-gray-600 tabular-nums">{competitor.employees || "—"}</span>
        </td>

        {/* Key Markets */}
        <td className="py-3.5 px-4 align-middle hidden xl:table-cell">
          <span className="text-[12px] font-semibold text-gray-500">{competitor.keyMarkets.slice(0, 3).join(" · ")}</span>
        </td>

        {/* Latest Activity */}
        <td className="py-3.5 px-4 align-middle max-w-[260px]">
          {signal ? (
            <div>
              <span className="text-[10px] font-black text-[#A05AFF] bg-[#A05AFF]/10 px-1.5 py-0.5 rounded uppercase tracking-widest mr-2">
                {signal.type}
              </span>
              <span className="text-[12px] font-semibold text-gray-700 line-clamp-1">{signal.title}</span>
              <span className="text-[10px] font-bold text-gray-400 block mt-0.5">{signal.date}</span>
            </div>
          ) : (
            <span className="text-[12px] text-gray-300">No recent activity</span>
          )}
        </td>

        {/* Actions */}
        <td className="py-3.5 pr-5 pl-2 align-middle">
          <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
            <CompetitorRowActions
              competitorName={competitor.name}
              competitorSlug={competitor.slug}
              isFollowing={isFollowing}
              onFollow={onFollow}
              onRemove={onRemove}
              onEdit={onEdit}
            />
          </div>
        </td>
      </tr>
    </>
  );
}

export default function CompetitorTable({ primary, rows, followedIds, onFollow, onRemove, onEdit }: Props) {
  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <PrimaryRow {...primary} />
        <div className="flex flex-col items-center justify-center py-20 text-center px-6">
          <div className="w-14 h-14 bg-gray-50 rounded-full flex items-center justify-center mb-4">
            <Building2 className="w-6 h-6 text-gray-300" />
          </div>
          <h3 className="text-[16px] font-extrabold text-gray-900 mb-2">No competitors found</h3>
          <p className="text-[13px] font-medium text-gray-500 max-w-sm leading-relaxed">
            Try a different company, market or capability.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Primary Company */}
      <PrimaryRow {...primary} />

      {/* Section Divider */}
      <div className="px-6 py-2 border-b border-gray-200 bg-gray-50/50 flex items-center gap-3">
        <span className="text-[9px] font-black text-gray-400 uppercase tracking-[0.2em]">Tracked Competitors</span>
        <div className="h-px flex-1 bg-gray-100" />
        <span className="text-[10px] font-bold text-gray-400">{rows.length}</span>
      </div>

      {/* Competitor Rows */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              <th className="py-2.5 pl-6 pr-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Company</th>
              <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right hidden md:table-cell">Revenue</th>
              <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right hidden lg:table-cell">Employees</th>
              <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest hidden xl:table-cell">Key Markets</th>
              <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Latest Activity</th>
              <th className="py-2.5 pr-5 pl-2 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ competitor, signal }) => (
              <CompetitorRow
                key={competitor.id}
                competitor={competitor}
                signal={signal}
                isFollowing={followedIds.has(competitor.id)}
                onFollow={() => onFollow(competitor.id)}
                onRemove={() => onRemove(competitor.id)}
                onEdit={() => onEdit(competitor.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
