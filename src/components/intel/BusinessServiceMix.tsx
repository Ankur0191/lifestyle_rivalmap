"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, CheckCircle2, Database, ExternalLink, Hexagon } from "lucide-react";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import { cn } from "@/lib/utils";
import type { FilterState } from "@/lib/types";
import {
  PRESENCE_LEVELS,
  SERVICE_AREAS,
  SERVICE_AREA_LABELS,
  SERVICE_AREA_SHORT_LABELS,
  type PresenceLevel,
  type ServiceArea,
  type ServiceMixCompany,
  type ServiceMixEntry,
} from "@/data/serviceMix";

type PresenceConfig = { label: string; count: number };

function DotIndicator({
  count,
  activeColorClass = "bg-[#A05AFF]",
}: {
  count: number;
  activeColorClass?: string;
}) {
  if (count === 0) {
    return <span className="text-gray-300 font-bold text-[14px] leading-none">—</span>;
  }

  return (
    <span className="flex gap-0.5" aria-hidden="true">
      {[1, 2, 3].map((dot) => (
        <span
          key={dot}
          className={cn(
            "w-1.5 h-1.5 rounded-full transition-colors",
            dot <= count ? activeColorClass : "bg-transparent",
          )}
        />
      ))}
    </span>
  );
}

function formatCheckedDate(value: string | null): string {
  if (!value) return "Awaiting research";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function byCompanyArea(entries: ServiceMixEntry[]) {
  return new Map(entries.map((entry) => [`${entry.companyId}:${entry.serviceArea}`, entry]));
}

export default function BusinessServiceMix({
  filters,
  companies,
  entries,
  checkedAt,
  isLoading,
  loadError,
  isCollapsed,
  onToggle,
}: {
  filters: FilterState;
  companies: ServiceMixCompany[];
  entries: ServiceMixEntry[];
  checkedAt: string | null;
  isLoading: boolean;
  loadError: string | null;
  isCollapsed: boolean;
  onToggle: () => void;
}) {
  const [selectedService, setSelectedService] = useState<ServiceArea | "all">("all");

  const activeGlobalService = useMemo(() => {
    if (filters.businessLine.length !== 1) return null;
    const selected = filters.businessLine[0].toLowerCase();
    return SERVICE_AREAS.find((area) =>
      area === selected || SERVICE_AREA_LABELS[area].toLowerCase() === selected
    ) ?? null;
  }, [filters.businessLine]);

  const effectiveServiceFilter = activeGlobalService || selectedService;

  const visibleCompanies = useMemo(() => {
    if (filters.competitor.length === 0) return companies;
    return companies.filter((company) => filters.competitor.some((selected) =>
      selected.toLowerCase() === company.name.toLowerCase() ||
      selected.toLowerCase() === company.slug.toLowerCase()
    ));
  }, [companies, filters.competitor]);

  const entriesByCell = useMemo(() => byCompanyArea(entries), [entries]);

  const summary = useMemo(() => {
    const companyCoverage = visibleCompanies.map((company) => {
      const count = SERVICE_AREAS.filter((area) => {
        const entry = entriesByCell.get(`${company.id}:${area}`);
        return entry?.presence === "strong" || entry?.presence === "established";
      }).length;
      return { name: company.name, count };
    }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    const strongestLuxury = visibleCompanies
      .filter((company) => entriesByCell.get(`${company.id}:luxury`)?.presence === "strong")
      .slice(0, 3)
      .map((company) => company.name)
      .join(" · ");

    const strongDigital = visibleCompanies
      .filter((company) => {
        const presence = entriesByCell.get(`${company.id}:digital`)?.presence;
        return presence === "strong" || presence === "established";
      })
      .slice(0, 3)
      .map((company) => company.name)
      .join(" · ");

    return {
      broadest: companyCoverage.slice(0, 3).map((company) => company.name).join(" · "),
      luxury: strongestLuxury,
      digital: strongDigital,
    };
  }, [entriesByCell, visibleCompanies]);

  return (
    <CollapsibleSection
      id="service-mix"
      title="Business & Service Mix"
      subtitle="Compare evidence-backed service-line positioning across concierge specialists, loyalty platforms and premium-benefit ecosystems."
      isOpen={!isCollapsed}
      onToggle={onToggle}
      headerRight={
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-black text-[#1BCFB4] uppercase tracking-widest bg-[#1BCFB4]/10 px-2.5 py-1 rounded-full">
          <span>{isLoading ? "Loading" : visibleCompanies.length} Companies</span>
          <span className="w-1 h-1 bg-[#1BCFB4] rounded-full mx-0.5" />
          <span>7 Service Lines</span>
        </div>
      }
      themeClass="bg-[#1BCFB4]/[0.02] border-[#1BCFB4]/20"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2 shrink-0">Focus Area</span>
            <button
              type="button"
              onClick={() => setSelectedService("all")}
              className={cn(
                "px-3 py-1.5 rounded-md text-[11px] font-bold capitalize transition-colors shrink-0",
                effectiveServiceFilter === "all"
                  ? "bg-[#1BCFB4]/15 text-[#138F80]"
                  : "text-gray-500 hover:bg-gray-100 hover:text-gray-700",
              )}
            >
              All Areas
            </button>
            {SERVICE_AREAS.map((area) => (
              <button
                type="button"
                key={area}
                onClick={() => setSelectedService(area)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-[11px] font-bold capitalize transition-colors shrink-0",
                  effectiveServiceFilter === area
                    ? "bg-[#1BCFB4]/15 text-[#138F80]"
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-700",
                )}
              >
                {SERVICE_AREA_SHORT_LABELS[area]}
              </button>
            ))}
          </div>
          <span className="shrink-0 text-[10px] font-semibold text-slate-400">
            Evidence reviewed {formatCheckedDate(checkedAt)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-slate-100 bg-white/80 px-3 py-2 text-[10px] font-semibold text-slate-500">
          <span className="font-black uppercase tracking-wider text-slate-400">Evidence scale</span>
          <span className="inline-flex items-center gap-1.5"><span className="flex gap-0.5"><i className="h-1.5 w-1.5 rounded-full bg-slate-800" /><i className="h-1.5 w-1.5 rounded-full bg-slate-800" /><i className="h-1.5 w-1.5 rounded-full bg-slate-800" /></span> Core service</span>
          <span className="inline-flex items-center gap-1.5"><span className="flex gap-0.5"><i className="h-1.5 w-1.5 rounded-full bg-slate-800" /><i className="h-1.5 w-1.5 rounded-full bg-slate-800" /></span> Established</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-slate-800" /> Limited / adjacent</span>
          <span>— No direct first-party evidence found</span>
        </div>

        {loadError && (
          <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
            {loadError}
          </div>
        )}

        {isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm font-semibold text-slate-400">
            Loading sourced company and service-line evidence…
          </div>
        ) : visibleCompanies.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center">
            <p className="text-sm font-bold text-slate-700">No sourced service mix is available for this workspace yet.</p>
            <p className="mt-1 text-xs text-slate-400">This comparison is populated from the active workspace’s Supabase records.</p>
          </div>
        ) : (
          <>
            <div className="bg-white border border-[#1BCFB4]/20 rounded-xl shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b-2 border-gray-100 bg-gray-50/70">
                    <th className="py-3 px-5 text-[10px] font-black text-gray-500 uppercase tracking-widest sticky left-0 bg-gray-50/95 backdrop-blur z-20 border-r border-gray-100 min-w-[185px]">
                      Company
                    </th>
                    {SERVICE_AREAS.map((area) => {
                      const focused = effectiveServiceFilter === area;
                      const muted = effectiveServiceFilter !== "all" && !focused;
                      return (
                        <th
                          key={area}
                          className={cn(
                            "py-3 px-3 text-[10px] font-black uppercase tracking-widest text-center transition-opacity duration-300",
                            focused ? "text-[#138F80]" : "text-gray-400",
                            muted && "opacity-40",
                          )}
                        >
                          <span title={SERVICE_AREA_LABELS[area]}>{SERVICE_AREA_SHORT_LABELS[area]}</span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {visibleCompanies.map((company, rowIndex) => (
                    <tr
                      key={company.id}
                      className={cn(
                        "border-b border-gray-100 transition-colors group/row",
                        rowIndex % 2 === 0 ? "bg-white" : "bg-gray-50/30",
                        company.isPrimary && "!bg-[#A05AFF]/[0.025]",
                      )}
                    >
                      <td
                        className={cn(
                          "py-3 px-4 sticky left-0 z-10 border-r border-gray-100 transition-colors",
                          rowIndex % 2 === 0 ? "bg-white group-hover/row:bg-gray-50/80" : "bg-gray-50/90 group-hover/row:bg-gray-100",
                          company.isPrimary && "!bg-[#FAFAFF]",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={cn(
                            "text-[12px] font-extrabold tracking-tight",
                            company.isPrimary ? "text-[#A05AFF]" : "text-gray-900",
                          )}>
                            {company.name}
                          </span>
                          {company.isPrimary && (
                            <span className="text-[9px] font-black text-[#A05AFF] bg-[#A05AFF]/10 px-1.5 py-0.5 rounded">
                              PRIMARY
                            </span>
                          )}
                        </div>
                      </td>

                      {SERVICE_AREAS.map((area) => {
                        const cellData = entriesByCell.get(`${company.id}:${area}`);
                        const presence: PresenceLevel = cellData?.presence ?? "not_evidenced";
                        const presenceConfig: PresenceConfig = {
                          label: PRESENCE_LEVELS[presence].label,
                          count: PRESENCE_LEVELS[presence].count,
                        };
                        const focused = effectiveServiceFilter === area;
                        const muted = effectiveServiceFilter !== "all" && !focused;
                        const activeColor = company.isPrimary
                          ? "bg-[#A05AFF]"
                          : presence === "strong" ? "bg-gray-800" : "bg-gray-400";

                        return (
                          <td
                            key={area}
                            className={cn(
                              "py-2.5 px-3 text-center relative group/cell transition-all duration-300 hover:bg-[#1BCFB4]/5",
                              muted ? "opacity-30" : "opacity-100",
                            )}
                          >
                            <Link
                              href={`/competitors/${company.slug}?pillar=${cellData?.relatedPillar ?? "business-client-intelligence"}`}
                              aria-label={`${company.name}: ${SERVICE_AREA_SHORT_LABELS[area]} — ${presenceConfig.label}. View company intelligence.`}
                              className="w-full h-full min-h-8 flex items-center justify-center p-2 outline-none focus:ring-2 ring-[#1BCFB4]/50 rounded"
                            >
                              <DotIndicator count={presenceConfig.count} activeColorClass={activeColor} />
                            </Link>

                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-[270px] bg-white border border-gray-200 rounded-lg shadow-xl opacity-0 invisible group-hover/cell:opacity-100 group-hover/cell:visible transition-all duration-200 z-50 pointer-events-auto p-3 text-left">
                              <div className="flex items-start justify-between gap-2 mb-1.5">
                                <div>
                                  <div className="text-[12px] font-extrabold text-gray-900">{company.name}</div>
                                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-wider mt-0.5">{SERVICE_AREA_LABELS[area]}</div>
                                </div>
                                <span className="shrink-0 rounded bg-slate-50 px-1.5 py-1 text-[9px] font-bold text-slate-500">
                                  {presenceConfig.count}/3
                                </span>
                              </div>

                              <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-1">
                                {presenceConfig.label}
                              </div>
                              <p className="text-[11px] leading-relaxed text-slate-600 mb-2">
                                {cellData?.evidenceSummary || "No direct first-party evidence was found in the reviewed sources. This is not confirmation that the service is absent."}
                              </p>

                              {cellData?.capabilities.length ? (
                                <ul className="flex flex-col gap-1 mb-2">
                                  {cellData.capabilities.map((capability) => (
                                    <li key={capability} className="text-[11px] font-medium text-gray-700 flex items-start gap-1.5">
                                      <CheckCircle2 className="w-3 h-3 text-[#1BCFB4] shrink-0 mt-0.5" />
                                      <span className="leading-tight">{capability}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-[10px] italic text-slate-400 mb-2">No capability was assigned without direct evidence.</p>
                              )}

                              <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-2 text-[9px] font-bold text-gray-400">
                                <span>{cellData?.sourcesCount ?? 0} first-party source{cellData?.sourcesCount === 1 ? "" : "s"}</span>
                                <span>{cellData ? formatCheckedDate(cellData.checkedAt) : "Not reviewed"}</span>
                              </div>

                              {cellData?.evidenceSources.length ? (
                                <div className="mt-2 flex flex-col gap-1.5">
                                  {cellData.evidenceSources.map((source) => (
                                    <a
                                      key={source.url}
                                      href={source.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-start gap-1 text-[10px] font-bold text-[#168F83] hover:underline"
                                    >
                                      <ExternalLink className="h-3 w-3 shrink-0 mt-0.5" />
                                      <span>{source.title}</span>
                                    </a>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#1BCFB4]/10 flex items-center justify-center shrink-0">
                  <Hexagon className="w-4 h-4 text-[#1BCFB4]" />
                </div>
                <div>
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Broadest Evidence Coverage</div>
                  <div className="text-[12px] font-extrabold text-gray-800">{summary.broadest || "—"}</div>
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#A05AFF]/10 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4 text-[#A05AFF]" />
                </div>
                <div>
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Strongest Concierge Offering</div>
                  <div className="text-[12px] font-extrabold text-gray-800">{summary.luxury || "—"}</div>
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#4BCBEB]/10 flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4 text-[#4BCBEB]" />
                </div>
                <div>
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Digital Service Evidence</div>
                  <div className="text-[12px] font-extrabold text-gray-800">{summary.digital || "—"}</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </CollapsibleSection>
  );
}
