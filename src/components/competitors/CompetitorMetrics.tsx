"use client";

import { cn } from "@/lib/utils";
import { Competitor } from "@/data/mockCompetitors";
import { IntelligenceSignal } from "@/lib/types";
import { TrendingUp, Users, Activity, Globe, Zap } from "lucide-react";

type Metric = {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  color: string;
  bg: string;
};

export default function CompetitorMetrics({
  competitors,
  signals,
}: {
  competitors: Competitor[];
  signals: IntelligenceSignal[];
}) {
  const tracked = competitors.filter(c => !c.isPrimary && c.isTracked);
  const directCompetitors = tracked.filter(c => !c.providerType || c.providerType === "competitor");
  const marketReferences = tracked.filter(c => c.providerType === "market_reference");
  const recentlyAdded = directCompetitors.filter(c => c.status === "recently-added");

  // Derive signals count for non-primary competitors
  const trackedSlugs = new Set(tracked.map(c => c.slug));
  const relevantSignals = signals.filter(s => trackedSlugs.has(s.company.slug));
  const activeCompanies = new Set(relevantSignals.map(s => s.company.slug)).size;

  const allMarkets = new Set(tracked.flatMap(c => c.keyMarkets));
  const marketsLabel = allMarkets.size >= 6 ? "Global" : `${allMarkets.size} Regions`;

  const metrics: Metric[] = [
    {
      label: "Tracked Competitors",
      value: String(directCompetitors.length),
      icon: Users,
      color: "text-[#A05AFF]",
      bg: "bg-[#A05AFF]/10",
    },
    {
      label: "Market References",
      value: String(marketReferences.length),
      icon: Globe,
      color: "text-slate-600",
      bg: "bg-slate-100",
    },
    {
      label: "Recently Added",
      value: String(recentlyAdded.length),
      icon: Zap,
      color: "text-[#FE9496]",
      bg: "bg-[#FE9496]/10",
    },
    {
      label: "Major Moves",
      value: String(relevantSignals.length),
      sub: "intelligence signals",
      icon: Activity,
      color: "text-[#1BCFB4]",
      bg: "bg-[#1BCFB4]/10",
    },
    {
      label: "Companies with Recent Activity",
      value: String(activeCompanies),
      sub: "of direct competitors",
      icon: TrendingUp,
      color: "text-[#4BCBEB]",
      bg: "bg-[#4BCBEB]/10",
    },
    {
      label: "Markets Covered",
      value: marketsLabel,
      icon: Globe,
      color: "text-[#9E58FF]",
      bg: "bg-[#9E58FF]/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {metrics.map((m) => (
        <div
          key={m.label}
          className="bg-white border border-gray-200 rounded-xl px-5 py-4 shadow-sm flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-tight">{m.label}</span>
            <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center", m.bg)}>
              <m.icon className={cn("w-3.5 h-3.5", m.color)} />
            </div>
          </div>
          <div>
            <span className="text-[26px] font-black text-gray-900 leading-none">{m.value}</span>
            {m.sub && <p className="text-[11px] font-semibold text-gray-400 mt-0.5">{m.sub}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
