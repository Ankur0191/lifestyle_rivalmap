"use client";

import {
  PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, LabelList,
  ResponsiveContainer,
} from "recharts";
import type { GovernancePerson, GovernanceShareholder } from "@/lib/intelligence/types";
import { MockDataBanner } from "@/components/ui/MockDataBanner";

const CHART_COLORS = ["#A05AFF", "#1BCFB4", "#4BCBEB", "#FE9496", "#9E58FF", "#FF8C42", "#f59e0b", "#64748b"];

type Props = {
  boardMembers: GovernancePerson[];
  shareholders: GovernanceShareholder[];
  isMock: boolean;
};

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
      <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4">{title}</h4>
      {children}
    </div>
  );
}

function SourceNote({ isMock }: { isMock: boolean }) {
  if (isMock) return <div className="mt-3"><MockDataBanner compact /></div>;
  return <p className="text-[10px] text-gray-400 mt-2">Charts derived from structured governance records. Accuracy depends on source quality and recency.</p>;
}

// Chart 1: Shareholder Ownership Donut
function OwnershipDonut({ shareholders, isMock }: { shareholders: GovernanceShareholder[]; isMock: boolean }) {
  const knownTotal = shareholders.reduce((sum, s) => sum + s.percentage, 0);
  const pieData = [
    ...shareholders.map((s, i) => ({ name: s.name, value: s.percentage, fill: CHART_COLORS[i % CHART_COLORS.length] })),
    { name: "Other / Undisclosed", value: parseFloat(Math.max(0, 100 - knownTotal).toFixed(2)), fill: "#e5e7eb" },
  ].filter(d => d.value > 0);

  return (
    <ChartCard title="Shareholder Ownership">
      <div className="flex flex-col items-center">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" nameKey="name" paddingAngle={2}>
              {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
            </Pie>
            <Tooltip formatter={(value) => `${(value as number).toFixed(2)}%`} />
          </PieChart>
        </ResponsiveContainer>
        <ul className="w-full space-y-1 mt-2 max-h-28 overflow-y-auto">
          {pieData.slice(0, 6).map((d, i) => (
            <li key={i} className="flex items-center gap-2 text-[11px] font-medium text-gray-600">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.fill }} />
              <span className="truncate flex-1">{d.name}</span>
              <span className="font-bold tabular-nums">{d.value.toFixed(2)}%</span>
            </li>
          ))}
        </ul>
      </div>
      <SourceNote isMock={isMock} />
    </ChartCard>
  );
}

// Chart 2: Ownership Concentration Horizontal Bar
function ConcentrationBar({ shareholders, isMock }: { shareholders: GovernanceShareholder[]; isMock: boolean }) {
  const barData = [...shareholders]
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 8)
    .map(s => ({
      name: s.name.length > 26 ? s.name.slice(0, 26) + "…" : s.name,
      value: s.percentage,
    }));

  return (
    <ChartCard title="Ownership Concentration">
      <ResponsiveContainer width="100%" height={barData.length * 36 + 20}>
        <BarChart layout="vertical" data={barData} margin={{ left: 0, right: 45, top: 4, bottom: 0 }}>
          <XAxis type="number" domain={[0, Math.max(20, Math.ceil((barData[0]?.value ?? 20) / 5) * 5)]}
            tickFormatter={v => `${v}%`} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
          <Bar dataKey="value" fill="#A05AFF" radius={[0, 4, 4, 0]}>
            <LabelList dataKey="value" position="right" formatter={(v: unknown) => `${(v as number)}%`}
              style={{ fontSize: 10, fontWeight: 700, fill: "#374151" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <SourceNote isMock={isMock} />
    </ChartCard>
  );
}

// Chart 3: Board Composition Breakdown (CSS segmented bar)
function BoardComposition({ boardMembers, isMock }: { boardMembers: GovernancePerson[]; isMock: boolean }) {
  const total = boardMembers.length;
  if (total === 0) return null;

  const groups = {
    "Non-executive": boardMembers.filter(m => m.subRole === "Non-executive").length,
    "Independent":   boardMembers.filter(m => m.subRole === "Independent").length,
    "Executive":     boardMembers.filter(m => m.subRole === "Executive").length,
  };
  const other = total - groups["Non-executive"] - groups["Independent"] - groups["Executive"];

  const segments = [
    { label: "Non-executive", count: groups["Non-executive"], color: "#1BCFB4" },
    { label: "Independent",   count: groups["Independent"],   color: "#4BCBEB" },
    { label: "Executive",     count: groups["Executive"],     color: "#A05AFF" },
    ...(other > 0 ? [{ label: "Other", count: other, color: "#e5e7eb" }] : []),
  ].filter(s => s.count > 0);

  return (
    <ChartCard title="Board Composition">
      <div className="flex gap-3 mb-3 flex-wrap">
        {segments.map(s => (
          <div key={s.label} className="flex items-center gap-2 text-[11px] font-bold" style={{ color: s.color === "#e5e7eb" ? "#9ca3af" : s.color }}>
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
            {s.count} {s.label}
          </div>
        ))}
      </div>
      <div className="h-4 rounded-full overflow-hidden flex bg-gray-100">
        {segments.map(s => (
          <div
            key={s.label}
            style={{ width: `${(s.count / total) * 100}%`, background: s.color }}
            title={`${s.label}: ${s.count} (${Math.round((s.count / total) * 100)}%)`}
          />
        ))}
      </div>
      <p className="text-[10px] text-gray-400 mt-2">{total} board members total</p>
      <SourceNote isMock={isMock} />
    </ChartCard>
  );
}

// Optional Chart 4: Tenure Distribution
function TenureDistribution({ boardMembers, isMock }: { boardMembers: GovernancePerson[]; isMock: boolean }) {
  const withSince = boardMembers.filter(m => m.since && /^\d{4}$/.test(m.since));
  if (withSince.length < 4) return null;

  const currentYear = new Date().getFullYear();
  const buckets = [
    { name: "0–2 yrs", value: 0 },
    { name: "3–5 yrs", value: 0 },
    { name: "6–10 yrs", value: 0 },
    { name: "10+ yrs", value: 0 },
  ];

  withSince.forEach(m => {
    const years = currentYear - parseInt(m.since!, 10);
    if (years <= 2)       buckets[0].value++;
    else if (years <= 5)  buckets[1].value++;
    else if (years <= 10) buckets[2].value++;
    else                  buckets[3].value++;
  });

  const data = buckets.filter(b => b.value > 0);

  return (
    <ChartCard title="Board Tenure Distribution">
      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
          <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Bar dataKey="value" fill="#9E58FF" radius={[4, 4, 0, 0]}>
            <LabelList dataKey="value" position="top" style={{ fontSize: 11, fontWeight: 700, fill: "#374151" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <SourceNote isMock={isMock} />
    </ChartCard>
  );
}

export default function GovernanceCharts({ boardMembers, shareholders, isMock }: Props) {
  if (shareholders.length === 0 && boardMembers.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {shareholders.length > 0 && <OwnershipDonut shareholders={shareholders} isMock={isMock} />}
      {shareholders.length > 1 && <ConcentrationBar shareholders={shareholders} isMock={isMock} />}
      {boardMembers.length > 0 && <BoardComposition boardMembers={boardMembers} isMock={isMock} />}
      {boardMembers.length > 0 && <TenureDistribution boardMembers={boardMembers} isMock={isMock} />}
    </div>
  );
}
