"use client";

import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";
import { CompetitorStatus } from "@/data/mockCompetitors";

const GEOGRAPHIES = ["Global", "Europe", "APAC", "North America", "India", "Middle East", "Latin America"];
const BUSINESS_LINES = ["Banking & Premium Cardholder Concierge", "Luxury Lifestyle & Personal Concierge", "Travel Management & Travel Benefits", "Rewards, Loyalty & Benefits Management", "Employee Concierge & Corporate Benefits", "Experiences, Hospitality & Lifestyle Partnerships", "Digital Concierge & Technology-enabled Services"];
const ACTIVITY_TYPES = ["All", "M&A", "Financial", "Pricing", "Leadership", "Hiring", "Product", "Expansion", "Regulation"];
const STATUS_OPTIONS: { label: string; value: CompetitorStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Tracked", value: "tracked" },
  { label: "Recently Added", value: "recently-added" },
  { label: "Paused", value: "paused" },
];

export type CompetitorFilterState = {
  search: string;
  geography: string[];
  businessLine: string[];
  activityType: string;
  status: CompetitorStatus | "all";
};

function MultiSelect({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest shrink-0">{label}</span>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => {
          const isSelected = selected.includes(opt);
          return (
            <button
              key={opt}
              onClick={() => onToggle(opt)}
              className={cn(
                "px-2.5 py-1 rounded-md text-[11px] font-bold transition-all",
                isSelected
                  ? "bg-[#A05AFF]/10 text-[#A05AFF]"
                  : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function CompetitorFilters({
  filters,
  setFilters,
  sortBy,
  setSortBy,
}: {
  filters: CompetitorFilterState;
  setFilters: (f: CompetitorFilterState) => void;
  sortBy: string;
  setSortBy: (s: string) => void;
}) {
  const hasActive =
    filters.search ||
    filters.geography.length > 0 ||
    filters.businessLine.length > 0 ||
    filters.activityType !== "All" ||
    filters.status !== "all";

  const reset = () =>
    setFilters({ search: "", geography: [], businessLine: [], activityType: "All", status: "all" });

  const toggleGeo = (v: string) =>
    setFilters({
      ...filters,
      geography: filters.geography.includes(v)
        ? filters.geography.filter(g => g !== v)
        : [...filters.geography, v],
    });

  const toggleBiz = (v: string) =>
    setFilters({
      ...filters,
      businessLine: filters.businessLine.includes(v)
        ? filters.businessLine.filter(b => b !== v)
        : [...filters.businessLine, v],
    });

  const SORT_OPTIONS = [
    { label: "Recent Activity", value: "activity" },
    { label: "Company", value: "name" },
    { label: "Revenue", value: "revenue" },
    { label: "Employees", value: "employees" },
    { label: "Recently Added", value: "added" },
  ];

  return (
    <div className="bg-white border-b border-gray-200 px-6 lg:px-10 py-4 flex flex-col gap-3">

      {/* Row 1: Search + Sort + Status */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-[320px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            id="competitor-search"
            type="text"
            placeholder="Search competitors..."
            value={filters.search}
            onChange={e => setFilters({ ...filters, search: e.target.value })}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-[13px] font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 focus:border-[#A05AFF]/50"
          />
          {filters.search && (
            <button onClick={() => setFilters({ ...filters, search: "" })} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600" />
            </button>
          )}
        </div>

        {/* Status Segmented Control */}
        <div className="flex items-center gap-0 bg-gray-100 rounded-lg p-0.5">
          {STATUS_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => setFilters({ ...filters, status: opt.value })}
              className={cn(
                "px-3 py-1.5 rounded-md text-[11px] font-bold transition-all",
                filters.status === opt.value
                  ? "bg-white shadow-sm text-gray-900"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Sort</span>
          <div className="flex items-center gap-1">
            {SORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => setSortBy(opt.value)}
                className={cn(
                  "px-2.5 py-1.5 rounded-md text-[11px] font-bold transition-colors",
                  sortBy === opt.value ? "bg-[#A05AFF]/10 text-[#A05AFF]" : "text-gray-500 hover:text-gray-800"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reset */}
        {hasActive && (
          <button
            onClick={reset}
            className="text-[11px] font-bold text-gray-500 hover:text-[#A05AFF] transition-colors flex items-center gap-1"
          >
            <X className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>

      {/* Row 2: Geography + Business Line + Activity */}
      <div className="flex flex-wrap items-start gap-4">
        <MultiSelect label="Region" options={GEOGRAPHIES} selected={filters.geography} onToggle={toggleGeo} />
        <MultiSelect label="Service line" options={BUSINESS_LINES} selected={filters.businessLine} onToggle={toggleBiz} />
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest shrink-0">Activity</span>
          <div className="flex flex-wrap gap-1">
            {ACTIVITY_TYPES.map(t => (
              <button
                key={t}
                onClick={() => setFilters({ ...filters, activityType: t })}
                className={cn(
                  "px-2.5 py-1 rounded-md text-[11px] font-bold transition-all",
                  filters.activityType === t
                    ? "bg-[#1BCFB4]/10 text-[#1BCFB4]"
                    : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
