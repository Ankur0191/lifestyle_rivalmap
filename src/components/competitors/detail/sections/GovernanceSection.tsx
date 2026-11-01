"use client";

import type { GovernanceIntelligence } from "@/lib/intelligence/types";
import { MockDataBanner } from "@/components/ui/MockDataBanner";
import { HighlightBadge } from "@/components/ui/HighlightBadge";
import { SourceButton } from "@/components/ui/SourceButton";
import GovernanceCharts from "./governance/GovernanceCharts";
import { exportBoardAsCSV, exportShareholdersAsCSV, exportExecutivesAsCSV } from "@/lib/export/exportUtils";
import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  governance: GovernanceIntelligence;
  competitorName: string;
  isMock: boolean;
  onCommentItem: (itemId: string) => void;
};

function MetricCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
      <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{label}</div>
      <div className="text-[15px] font-extrabold text-gray-900">{value}</div>
    </div>
  );
}

function TableHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-widest">{children}</h3>
    </div>
  );
}

export default function GovernanceSection({ governance, competitorName, isMock, onCommentItem }: Props) {
  const { boardMembers, executives, shareholders, metrics } = governance;

  return (
    <div className="space-y-8">
      {isMock && <MockDataBanner />}

      {/* Metrics row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard label="Board Members" value={metrics.boardCount} />
        <MetricCard label="Executives" value={metrics.executiveCount} />
        <MetricCard label="C-Suite" value={metrics.csuiteCount} />
        <MetricCard label="Largest Holder" value={metrics.largestShareholder} />
        <MetricCard label="Top-5 Concentration" value={`${metrics.ownershipConcentration}%`} />
        <MetricCard label="Total Tracked" value={boardMembers.length + executives.length + shareholders.length} />
      </div>

      {/* Charts */}
      <GovernanceCharts boardMembers={boardMembers} shareholders={shareholders} isMock={isMock} />

      {/* Board of Directors */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <TableHeader>Board of Directors</TableHeader>
          <button onClick={() => exportBoardAsCSV(boardMembers, competitorName)} className="text-[11px] font-bold text-gray-400 hover:text-gray-700 transition-colors">
            Export CSV ↓
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {["Name", "Role", "Type", "Since", "Nationality", "Source", ""].map(h => (
                  <th key={h} className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest first:pl-5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {boardMembers.map(person => (
                <tr key={person.id} className="border-b border-gray-100 hover:bg-gray-50/70 transition-colors">
                  <td className="py-3 pl-5 pr-4 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-extrabold text-gray-900">{person.name}</span>
                      {person.highlight && <HighlightBadge {...person.highlight} />}
                    </div>
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <span className="text-[12px] font-semibold text-gray-700">{person.role}</span>
                  </td>
                  <td className="py-3 px-4 align-middle">
                    {person.subRole && (
                      <span className={cn("text-[10px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest",
                        person.subRole === "Independent" ? "bg-[#4BCBEB]/10 text-[#4BCBEB]" :
                        person.subRole === "Executive" ? "bg-[#A05AFF]/10 text-[#A05AFF]" :
                        "bg-[#1BCFB4]/10 text-[#1BCFB4]"
                      )}>
                        {person.subRole}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <span className="text-[12px] text-gray-500">{person.since ?? "—"}</span>
                  </td>
                  <td className="py-3 px-4 align-middle hidden lg:table-cell">
                    <span className="text-[12px] text-gray-500">{person.nationality ?? "—"}</span>
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <SourceButton source={person.source} />
                  </td>
                  <td className="py-3 pr-4 pl-2 align-middle">
                    <button onClick={() => onCommentItem(person.id)} className="text-gray-300 hover:text-[#A05AFF] transition-colors" title="Add comment">
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Executive Committee */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <TableHeader>Executive Committee</TableHeader>
          <button onClick={() => exportExecutivesAsCSV(executives, competitorName)} className="text-[11px] font-bold text-gray-400 hover:text-gray-700 transition-colors">
            Export CSV ↓
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-left border-collapse min-w-[480px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {["Name", "Title", "Since", "Source", ""].map(h => (
                  <th key={h} className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest first:pl-5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {executives.map(person => (
                <tr key={person.id} className="border-b border-gray-100 hover:bg-gray-50/70 transition-colors">
                  <td className="py-3 pl-5 pr-4 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-extrabold text-gray-900">{person.name}</span>
                      {person.highlight && <HighlightBadge {...person.highlight} />}
                    </div>
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <span className="text-[12px] font-semibold text-gray-700">{person.role}</span>
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <span className="text-[12px] text-gray-500">{person.since ?? "—"}</span>
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <SourceButton source={person.source} />
                  </td>
                  <td className="py-3 pr-4 pl-2 align-middle">
                    <button onClick={() => onCommentItem(person.id)} className="text-gray-300 hover:text-[#A05AFF] transition-colors">
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shareholders */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <TableHeader>Shareholder Structure</TableHeader>
          <button onClick={() => exportShareholdersAsCSV(shareholders, competitorName)} className="text-[11px] font-bold text-gray-400 hover:text-gray-700 transition-colors">
            Export CSV ↓
          </button>
        </div>
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-left border-collapse min-w-[440px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {["Shareholder", "% Held", "Change", "As Of", "Source", ""].map(h => (
                  <th key={h} className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest first:pl-5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shareholders.map(s => {
                const diff = s.previousPercentage != null
                  ? parseFloat((s.percentage - s.previousPercentage).toFixed(2))
                  : null;
                return (
                  <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50/70 transition-colors">
                    <td className="py-3 pl-5 pr-4 align-middle">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-extrabold text-gray-900">{s.name}</span>
                        {s.highlight && <HighlightBadge {...s.highlight} />}
                      </div>
                    </td>
                    <td className="py-3 px-4 align-middle">
                      <span className="text-[13px] font-bold tabular-nums text-gray-900">{s.percentage}%</span>
                    </td>
                    <td className="py-3 px-4 align-middle">
                      {diff != null ? (
                        <span className={cn("text-[12px] font-black tabular-nums", diff > 0 ? "text-[#1BCFB4]" : diff < 0 ? "text-[#FE9496]" : "text-gray-400")}>
                          {diff > 0 ? `+${diff}% ▲` : diff < 0 ? `${diff}% ▼` : "→"}
                        </span>
                      ) : <span className="text-[12px] text-gray-300">—</span>}
                    </td>
                    <td className="py-3 px-4 align-middle">
                      <span className="text-[12px] text-gray-500">{s.asOfDate ?? "—"}</span>
                    </td>
                    <td className="py-3 px-4 align-middle">
                      <SourceButton source={s.source} />
                    </td>
                    <td className="py-3 pr-4 pl-2 align-middle">
                      <button onClick={() => onCommentItem(s.id)} className="text-gray-300 hover:text-[#A05AFF] transition-colors">
                        <MessageCircle className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
