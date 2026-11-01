"use client";

import { useTechnology } from "@/lib/hooks/useTechnology";
import IntelligenceLoadingPanel from "@/components/ui/IntelligenceLoadingPanel";
import { Activity, Shield, Zap, Globe, Server, Code, Database, Cpu, ShoppingCart, BarChart3, Inbox, RefreshCw, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  competitorId: string;
  competitorName: string;
  organizationId?: string | null;
};

const CATEGORY_CONFIG: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  "JavaScript frameworks": { icon: Code,        color: "#A05AFF", bg: "#A05AFF15" },
  "Web frameworks":        { icon: Code,        color: "#A05AFF", bg: "#A05AFF15" },
  "CDN":                   { icon: Globe,       color: "#4BCBEB", bg: "#4BCBEB15" },
  "Analytics":             { icon: BarChart3,   color: "#F5A623", bg: "#F5A62315" },
  "Tag managers":          { icon: BarChart3,   color: "#F5A623", bg: "#F5A62315" },
  "Security":              { icon: Shield,      color: "#1BCFB4", bg: "#1BCFB415" },
  "Server":                { icon: Server,      color: "#6366F1", bg: "#6366F115" },
  "Database":              { icon: Database,    color: "#EF4444", bg: "#EF444415" },
  "Ecommerce":             { icon: ShoppingCart,color: "#EC4899", bg: "#EC489915" },
  "Performance":           { icon: Zap,         color: "#10B981", bg: "#10B98115" },
  "default":               { icon: Cpu,         color: "#9ca3af", bg: "#9ca3af15" },
};

function getCategoryConfig(category: string) {
  return CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG["default"];
}

function ConfidencePip({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const color = score >= 0.8 ? "#1BCFB4" : score >= 0.5 ? "#F5A623" : "#9ca3af";
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-[10px] font-bold tabular-nums" style={{ color }}>{pct}%</span>
    </div>
  );
}

export default function TechnologySection({ competitorId, competitorName, organizationId }: Props) {
  const { techSummary, loading, refreshing, realtimeConnected, error, reload } = useTechnology(competitorId, organizationId);

  if (loading) {
    return (
      <IntelligenceLoadingPanel
        title={`Mapping the technology surface for ${competitorName}`}
        subtitle="Reading monitored assets, latest observations and detected technologies."
        accent="teal"
      />
    );
  }

  if (error && !techSummary) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center px-6">
        <p className="text-[13px] font-extrabold text-gray-700 mb-1">Error loading technology data</p>
        <p className="text-[12px] text-red-500 mb-4">{error}</p>
        <button onClick={reload}
          className="px-4 py-2 text-[12px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5">
          Retry
        </button>
      </div>
    );
  }

  if (!techSummary || techSummary.stack.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center px-6">
        <div className="w-12 h-12 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-center mb-3">
          <Inbox className="w-5 h-5 text-gray-300" />
        </div>
        <p className="text-[13px] font-extrabold text-gray-700 mb-1">No technology data found</p>
        <p className="text-[12px] text-gray-400 max-w-xs leading-relaxed">
          Technology stack intelligence for {competitorName} will appear after the next scan.
        </p>
      </div>
    );
  }

  const { stack, categoryCounts, recentChanges, assets, changeEvents } = techSummary;
  const activeStack = stack.filter(s => !s.isRemoved);
  const newTechs = activeStack.filter(s => s.isNew);
  const removedTechs = stack.filter(s => s.isRemoved);

  // Group by category
  const byCategory = activeStack.reduce((acc, t) => {
    if (!acc[t.category]) acc[t.category] = [];
    acc[t.category].push(t);
    return acc;
  }, {} as Record<string, typeof stack>);

  const sortedCategories = Object.entries(byCategory)
    .sort((a, b) => b[1].length - a[1].length);

  return (
    <div className="space-y-5">
      {(refreshing || error || realtimeConnected) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-white px-3 py-2">
          <span className="inline-flex items-center gap-2 text-[10px] font-semibold text-slate-500">
            <span className={`h-1.5 w-1.5 rounded-full ${realtimeConnected ? "bg-emerald-500" : "bg-amber-400"}`} />
            {realtimeConnected ? "Technology changes syncing live" : refreshing ? "Refreshing cached technology data…" : "Live sync reconnecting"}
          </span>
          {error && (
            <span role="status" className="text-[10px] font-semibold text-amber-700">
              Showing last available scan. <button type="button" onClick={() => void reload()} className="underline underline-offset-2">Retry refresh</button>
            </span>
          )}
          {refreshing && !error && <Activity className="h-3.5 w-3.5 animate-pulse text-teal-600" />}
        </div>
      )}
      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3">
          <p className="text-[22px] font-extrabold text-gray-900 leading-tight">{activeStack.length}</p>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Technologies Detected</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3">
          <p className="text-[22px] font-extrabold text-gray-900 leading-tight">{assets.length}</p>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Assets Monitored</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3">
          <p className="text-[22px] font-extrabold text-[#1BCFB4] leading-tight">{newTechs.length}</p>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">New (30 days)</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3">
          <p className="text-[22px] font-extrabold text-[#FE9496] leading-tight">{recentChanges}</p>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Recent Changes</p>
        </div>
      </div>

      {/* Category breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {sortedCategories.map(([cat, techs]) => {
          const config = getCategoryConfig(cat);
          const Icon = config.icon;
          return (
            <div key={cat}
              className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: config.bg }}>
                  <Icon className="w-3.5 h-3.5" style={{ color: config.color }} strokeWidth={2.5} />
                </div>
                <span className="text-[11px] font-black text-gray-500 uppercase tracking-wider truncate">{cat}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {techs.slice(0, 4).map(t => (
                  <span key={t.technology}
                    className={cn(
                      "text-[10px] font-bold px-1.5 py-0.5 rounded border",
                      t.isNew ? "bg-[#1BCFB4]/10 text-[#1BCFB4] border-[#1BCFB4]/30" : "bg-gray-50 text-gray-600 border-gray-200"
                    )}>
                    {t.technology}
                    {t.version && <span className="opacity-60 ml-0.5">v{t.version}</span>}
                  </span>
                ))}
                {techs.length > 4 && (
                  <span className="text-[10px] text-gray-400 font-semibold">+{techs.length - 4} more</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Full stack table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
          <p className="text-[12px] font-extrabold text-gray-700 uppercase tracking-widest">Full Technology Stack</p>
          <button onClick={reload} className="text-gray-400 hover:text-[#A05AFF] transition-colors" title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[500px]">
            <thead>
              <tr className="border-b border-gray-100">
                {["Technology", "Category", "Version", "Hostname", "Confidence"].map(h => (
                  <th key={h} className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest first:pl-5">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeStack.map((t, i) => {
                const config = getCategoryConfig(t.category);
                const Icon = config.icon;
                return (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                    <td className="py-2.5 pl-5 pr-4 align-middle">
                      <div className="flex items-center gap-2">
                        <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: config.color }} />
                        <span className="text-[13px] font-semibold text-gray-900">{t.technology}</span>
                        {t.isNew && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#1BCFB4]/10 text-[#1BCFB4] uppercase tracking-wider border border-[#1BCFB4]/20">
                            NEW
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 align-middle">
                      <span className="text-[11px] font-semibold text-gray-500">{t.category}</span>
                    </td>
                    <td className="py-2.5 px-4 align-middle">
                      <span className="text-[12px] text-gray-400 font-mono">{t.version ?? "—"}</span>
                    </td>
                    <td className="py-2.5 px-4 align-middle">
                      <span className="text-[11px] text-gray-500 font-mono truncate max-w-[160px] block">{t.hostname}</span>
                    </td>
                    <td className="py-2.5 px-4 align-middle">
                      <ConfidencePip score={t.confidence} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent changes */}
      {changeEvents.length > 0 && (
        <div>
          <p className="text-[12px] font-extrabold text-gray-700 uppercase tracking-widest mb-3">Recent Changes (30 days)</p>
          <div className="space-y-2">
            {changeEvents.slice(0, 10).map(ev => (
              <div key={ev.id}
                className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-sm">
                {ev.change_type === "added" ? (
                  <TrendingUp className="w-4 h-4 text-[#1BCFB4] shrink-0" />
                ) : ev.change_type === "removed" ? (
                  <TrendingDown className="w-4 h-4 text-[#FE9496] shrink-0" />
                ) : (
                  <Zap className="w-4 h-4 text-[#F5A623] shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <span className="text-[12px] font-bold text-gray-800">{ev.technology}</span>
                  <span className={cn(
                    "ml-2 text-[10px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider",
                    ev.change_type === "added" ? "bg-[#1BCFB4]/10 text-[#1BCFB4]" :
                    ev.change_type === "removed" ? "bg-[#FE9496]/10 text-[#FE9496]" :
                    "bg-[#F5A623]/10 text-[#F5A623]"
                  )}>
                    {ev.change_type.replace(/_/g, " ")}
                  </span>
                </div>
                <span className="text-[11px] text-gray-400 shrink-0">
                  {new Date(ev.detected_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
