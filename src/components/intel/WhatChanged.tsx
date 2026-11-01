"use client";

import { useState, useMemo } from "react";
import IntelligenceItem from "./IntelligenceItem";
import { FilterState, IntelligenceSignal } from "@/lib/types";
import { Activity, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { normalizeSignalType, parseSignalDate } from "@/lib/intelligence/normalization";

const SIGNAL_PILLS = [
  "All",
  "M&A",
  "Financial",
  "Pricing",
  "Leadership",
  "Hiring",
  "Product",
  "Expansion",
  "Sustainability",
  "Regulation"
];

export default function WhatChanged({ initialData }: { initialData: IntelligenceSignal[] }) {
  const [secondarySignal, setSecondarySignal] = useState("All");
  const [sortField, setSortField] = useState<"date" | "company" | "signal">("date");

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    initialData.forEach((item) => {
      const canonical = normalizeSignalType(item.type, item.category, item.pillar);
      result.set(canonical, (result.get(canonical) ?? 0) + 1);
    });
    return result;
  }, [initialData]);

  const pillColor: Record<string, string> = {
    "M&A": "bg-violet-500",
    Financial: "bg-cyan-500",
    Pricing: "bg-rose-500",
    Leadership: "bg-teal-500",
    Hiring: "bg-emerald-500",
    Product: "bg-indigo-500",
    Expansion: "bg-blue-500",
    Sustainability: "bg-lime-600",
    Regulation: "bg-amber-500",
  };

  const filteredData = useMemo(() => {
    let data = initialData.filter((item) => {
      // Match canonical families so values like REGULATORY_ACTION, Regulation
      // and Regulatory all land in the same drill-down.
      if (secondarySignal !== "All") {
        const selected = normalizeSignalType(secondarySignal);
        const itemTypes = [item.type, item.category, item.pillar].map((value) => normalizeSignalType(value));
        if (!itemTypes.includes(selected) && item.type !== secondarySignal && item.category !== secondarySignal) return false;
      }
      return true;
    });

    // Sort a copy of the incoming data; "Most Recent" must actually put
    // the newest dated developments first.
    data.sort((a, b) => {
      if (sortField === "company") return a.company.name.localeCompare(b.company.name);
      if (sortField === "signal") return a.type.localeCompare(b.type);
      const aDate = parseSignalDate(a.date)?.getTime() ?? 0;
      const bDate = parseSignalDate(b.date)?.getTime() ?? 0;
      return bDate - aDate;
    });

    return data;
  }, [initialData, secondarySignal, sortField]);

  return (
    <div className="w-full">
      {/* Header controls only (Title is now handled by CollapsibleSection wrapper) */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Signal Pills */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
          {SIGNAL_PILLS.map((pill) => (
            <button
              key={pill}
              onClick={() => setSecondarySignal(pill)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-extrabold whitespace-nowrap transition-all",
                secondarySignal === pill
                  ? "bg-slate-900 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              {pill !== "All" && <span className={cn("h-1.5 w-1.5 rounded-full", pillColor[pill] ?? "bg-slate-400", secondarySignal === pill && "bg-white")} />}
              {pill}
              {pill !== "All" && <span className={cn("ml-0.5 text-[9px] tabular-nums", secondarySignal === pill ? "text-white/70" : "text-slate-400")}>{counts.get(normalizeSignalType(pill)) ?? 0}</span>}
            </button>
          ))}
        </div>

        {/* Sort Control */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-400">Sort</span>
          <select 
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-extrabold text-slate-700 outline-none transition hover:border-slate-300 focus:border-emerald-300 focus:ring-2 focus:ring-emerald-50"
            value={sortField}
            onChange={(e) => setSortField(e.target.value as any)}
          >
            <option value="date">Most Recent</option>
            <option value="company">Company</option>
            <option value="signal">Signal</option>
          </select>
        </div>
      </div>

      {/* Feed summary */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2.5">
        <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
          <Activity className="h-3.5 w-3.5 text-emerald-600" />
          <span><strong className="font-black text-slate-800">{filteredData.length.toLocaleString()}</strong> developments in view</span>
          <span className="text-slate-300">/</span>
          <span>{initialData.length.toLocaleString()} total matches</span>
        </div>
        <span className="rounded-md bg-white px-2 py-1 text-[9px] font-black uppercase tracking-wider text-emerald-700 ring-1 ring-inset ring-emerald-100">Sorted by {sortField === "date" ? "newest" : sortField}</span>
      </div>

      {/* Vertical Feed */}
      {filteredData.length > 0 ? (
        <div className="space-y-2.5">
          {filteredData.map((item) => (
            <IntelligenceItem
              key={item.id}
              item={item}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-12 shadow-sm flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
            <SearchX className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="text-[15px] font-extrabold text-gray-900 mb-1">No intelligence found</h3>
          <p className="text-[13px] font-medium text-gray-500 max-w-sm leading-relaxed">
            Try changing your filters or widening the time range.
          </p>
        </div>
      )}
    </div>
  );
}
