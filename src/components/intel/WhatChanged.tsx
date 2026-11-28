"use client";

import { useMemo, useState } from "react";
import IntelligenceItem from "./IntelligenceItem";
import type { IntelligenceSignal } from "@/lib/types";
import { Activity, ChevronDown, SearchX } from "lucide-react";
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
  "Regulation",
];

const PILL_COLORS: Record<string, string> = {
  "M&A": "bg-blue-500",
  Financial: "bg-cyan-500",
  Pricing: "bg-rose-500",
  Leadership: "bg-teal-500",
  Hiring: "bg-emerald-500",
  Product: "bg-indigo-500",
  Expansion: "bg-blue-500",
  Sustainability: "bg-lime-600",
  Regulation: "bg-amber-500",
};

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function publicationTime(item: IntelligenceSignal): number | null {
  const publishedAt = parseSignalDate(item.source?.publishedAt);
  return publishedAt && Number.isFinite(publishedAt.getTime()) ? publishedAt.getTime() : null;
}

export default function WhatChanged({ initialData }: { initialData: IntelligenceSignal[] }) {
  const [secondarySignal, setSecondarySignal] = useState("All");
  const [showAll, setShowAll] = useState(false);
  const visibleLimit = 6;

  // This feed intentionally uses source publication timestamps only. A record
  // without a valid publishedAt is not allowed to borrow its ingestion date.
  const publishedData = useMemo(() => {
    const now = Date.now();
    const cutoff = now - SEVEN_DAYS_MS;

    return initialData
      .map((item) => ({ item, publishedAt: publicationTime(item) }))
      .filter(({ publishedAt }) => publishedAt !== null && publishedAt >= cutoff && publishedAt <= now)
      .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0))
      .map(({ item, publishedAt }) => {
        const date = new Date(publishedAt as number);
        return {
          ...item,
          date: date.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
        };
      });
  }, [initialData]);

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    publishedData.forEach((item) => {
      const canonical = normalizeSignalType(item.type, item.category, item.pillar);
      result.set(canonical, (result.get(canonical) ?? 0) + 1);
    });
    return result;
  }, [publishedData]);

  const filteredData = useMemo(() => {
    if (secondarySignal === "All") return publishedData;
    const selected = normalizeSignalType(secondarySignal);
    return publishedData.filter((item) => {
      const itemTypes = [item.type, item.category, item.pillar].map((value) => normalizeSignalType(value));
      return itemTypes.includes(selected) || item.type === secondarySignal || item.category === secondarySignal;
    });
  }, [publishedData, secondarySignal]);

  const visibleItems = showAll ? filteredData : filteredData.slice(0, visibleLimit);

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[linear-gradient(110deg,#F8FAFC_0%,#FFFFFF_68%)] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Activity className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-extrabold tracking-tight text-slate-900">
                {filteredData.length.toLocaleString()} published update{filteredData.length === 1 ? "" : "s"}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                Rolling 7-day window · newest publication first
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Publication date
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {SIGNAL_PILLS.map((pill) => {
            const selected = secondarySignal === pill;
            const count = pill === "All" ? publishedData.length : counts.get(normalizeSignalType(pill)) ?? 0;
            return (
              <button
                key={pill}
                type="button"
                aria-pressed={selected}
                onClick={() => setSecondarySignal(pill)}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-[10px] font-extrabold transition-all",
                  selected
                    ? "bg-slate-900 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                {pill !== "All" && (
                  <span className={cn("h-1.5 w-1.5 rounded-full", PILL_COLORS[pill] ?? "bg-slate-400", selected && "bg-white")} />
                )}
                {pill}
                <span className={cn("ml-0.5 text-[9px] tabular-nums", selected ? "text-white/70" : "text-slate-400")}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredData.length > 0 ? (
        <>
          <div className="space-y-3">
            {visibleItems.map((item) => (
              <IntelligenceItem key={item.id} item={item} />
            ))}
          </div>

          {filteredData.length > visibleLimit && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((value) => !value)}
                aria-expanded={showAll}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-extrabold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:bg-slate-50"
              >
                {showAll ? "Show fewer updates" : `Show all ${filteredData.length} updates`}
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", showAll && "rotate-180")} />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
            <SearchX className="h-5 w-5" />
          </div>
          <h3 className="text-[14px] font-extrabold text-slate-900">No published updates in the last 7 days</h3>
          <p className="mt-1.5 max-w-sm text-[11px] leading-5 text-slate-500">
            This digest only includes records with a source publication date. Undated records and older developments stay out of the recent feed.
          </p>
        </div>
      )}
    </div>
  );
}
