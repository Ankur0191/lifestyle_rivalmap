"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { Competitor } from "@/lib/competitors/types";
import type { CompetitorIntelligence } from "@/lib/intelligence/types";
import { refreshCompetitorIntelligence } from "@/app/(app)/competitors/actions";
import { exportCompetitorReportAsPDF, exportSectionAsPDF } from "@/lib/export/exportUtils";

import CompetitorDetailHeader from "./CompetitorDetailHeader";
import CompetitorDetailSectionBoundary from "./CompetitorDetailSectionBoundary";
import DataSourceStatus from "./DataSourceStatus";
import SectionNavbar, { SECTION_IDS, type SectionId } from "./SectionNavbar";
import Link from "next/link";
import { companyWorkspaceHref } from "@/lib/competitors/workspace-links";
import { Download, FileText } from "lucide-react";
import SectionWrapper from "./SectionWrapper";
import OverviewSection from "./sections/OverviewSection";
import GovernanceSection from "./sections/GovernanceSection";
import GenericSection from "./sections/GenericSection";
import FinancialsSection from "./sections/FinancialsSection";
import HiringSection from "./sections/HiringSection";
import TechnologySection from "./sections/TechnologySection";
import LinkedInSection from "./sections/LinkedInSection";
import SocialIntelligenceSection from "./sections/SocialIntelligenceSection";
import type { IntelligenceSignal } from "@/lib/types";
import { formatPublishedDate, isVerifiedPublicationDateSource } from "@/lib/dateFormat";

import DelegateDialog from "./collaboration/DelegateDialog";
import ChatDrawer from "./collaboration/ChatDrawer";
import CommentsDrawer from "./collaboration/CommentsDrawer";

const locationEvent = "rivalmap:profile-section";
function subscribeLocation(callback: () => void) {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  window.addEventListener(locationEvent, callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
    window.removeEventListener(locationEvent, callback);
  };
}
function isSection(id: string | null): id is SectionId {
  return SECTION_IDS.some(section => section === id);
}
function getProfileLocation() { return window.location.search + window.location.hash; }
function getServerLocation() { return ""; }

type DialogState = { open: boolean; section: string };
type DrawerState = { open: boolean; section: string; itemId?: string };

type Props = {
  evidence?: React.ReactNode;
  competitor: Competitor;
  initialIntelligence: CompetitorIntelligence;
  organizationId: string | null;
  seeded?: boolean;
};

export default function CompetitorDetailClient({ competitor, initialIntelligence, organizationId, seeded, evidence }: Props) {
  const [intelligence, setIntelligence] = useState<CompetitorIntelligence>(initialIntelligence);
  const location = useSyncExternalStore(subscribeLocation, getProfileLocation, getServerLocation);
  const currentUrl = new URL("https://profile.invalid/" + location);
  const requested = currentUrl.searchParams.get("section") || currentUrl.searchParams.get("pillar") || currentUrl.hash.slice(1);
  const activeSection: SectionId = isSection(requested) ? requested : "overview";
  const requestedSection = activeSection;
  const selectedDevelopmentId = currentUrl.searchParams.get("development");
  const selectedRecordId = currentUrl.searchParams.get("record");

  const navigate = useCallback((id: SectionId) => {
    const url = new URL(window.location.href);
    ["section", "pillar", "development", "record"].forEach(key => url.searchParams.delete(key));
    url.hash = id;
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
    window.dispatchEvent(new Event(locationEvent));
    requestAnimationFrame(() => document.getElementById(id === "overview" ? "company-profile-top" : id)?.scrollIntoView({ block: "start" }));
  }, []);

  const [delegateDialog, setDelegateDialog] = useState<DialogState>({ open: false, section: "" });
  const [chatDrawer, setChatDrawer] = useState<DrawerState>({ open: false, section: "" });
  const [commentsDrawer, setCommentsDrawer] = useState<DrawerState>({ open: false, section: "" });

  // Treat persisted JSON as untrusted input: a partial/legacy intelligence
  // payload should never crash the whole competitor detail route.
  const safeSignals: IntelligenceSignal[] = Array.isArray(intelligence.signals) ? intelligence.signals : [];
  const safeNewsArticles = Array.isArray(intelligence.news?.articles) ? intelligence.news.articles : null;


  const handleRefreshSuccess = useCallback(async () => {
    try {
      const fresh = await refreshCompetitorIntelligence(competitor.id);
      setIntelligence(fresh);
    } catch {
      // keep existing data
    }
  }, [competitor.id]);

  useEffect(() => {
    if (!location || (!requested && !selectedDevelopmentId && !selectedRecordId)) return;
    const frame = requestAnimationFrame(() => document.getElementById(activeSection === "overview" ? "company-profile-top" : activeSection)?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [activeSection, location, requested, selectedDevelopmentId, selectedRecordId]);

  const sectionProps = (id: SectionId, label: string, data?: unknown) => ({
    id, label,
    onDelegate: () => setDelegateDialog({ open: true, section: id }),
    onChat: () => setChatDrawer({ open: true, section: id }),
    onComments: (itemId?: string) => setCommentsDrawer({ open: true, section: id, itemId }),
    onExport: data === undefined ? undefined : () => exportSectionAsPDF(id, label, data, competitor, intelligence.isMock),
  });
  const signalExport = (signals: IntelligenceSignal[]) => signals.map(s => ({
    date: s.date, type: s.type, title: s.title, source: s.source?.url ?? "—",
  }));
  const exportReport = () => exportCompetitorReportAsPDF(competitor, { ...intelligence, signals: safeSignals });

  // Prefer the normalized news_events feed over mixing every competitive signal into News.
  const newsSignals: IntelligenceSignal[] = safeNewsArticles
    ? safeNewsArticles.map(article => {
        const hasVerifiedPublicationDate = Boolean(
          article.publishedAt && isVerifiedPublicationDateSource(article.dateSource)
        );
        return {
          id: article.id,
          company: { name: competitor.name, slug: competitor.slug },
          pillar: "News",
          type: article.category || "News",
          category: article.category || "News",
          title: article.title,
          summary: article.summary ?? "",
          date: hasVerifiedPublicationDate ? formatPublishedDate(article.publishedAt) : "Date unavailable",
          source: {
            name: article.source?.title || "News source",
            url: article.url ?? article.source?.url,
            ...(hasVerifiedPublicationDate && article.publishedAt ? { publishedAt: article.publishedAt } : {}),
          },
        };
      })
    : safeSignals.filter(s =>
        s.pillar?.toLowerCase().includes("news") ||
        s.type?.toLowerCase().includes("news") ||
        s.category?.toLowerCase().includes("news")
      );

  const selectedDevelopmentSignal = selectedDevelopmentId
    ? safeSignals.find((signal) => signal.id === selectedDevelopmentId)
    : undefined;

  const isMaSignal = (signal: IntelligenceSignal) =>
    /m&a|acquisition|divest|merger|buyout/i.test([signal.pillar, signal.type, signal.category, signal.title].filter(Boolean).join(" "));
  const maSignals = [
    ...safeSignals.filter(isMaSignal),
    ...newsSignals.filter((signal) => isMaSignal(signal) && !safeSignals.some((existing) => existing.id === signal.id)),
  ];
  const resolvedMaSignals = selectedDevelopmentSignal && requestedSection === "ma"
    ? [selectedDevelopmentSignal, ...maSignals.filter((signal) => signal.id !== selectedDevelopmentSignal.id)]
    : maSignals;
  const resolvedNewsSignals = selectedDevelopmentSignal && requestedSection === "news"
    ? [selectedDevelopmentSignal, ...newsSignals.filter((signal) => signal.id !== selectedDevelopmentSignal.id)]
    : newsSignals;
  const expansionSignals = safeSignals.filter(s =>
    s.pillar?.toLowerCase().includes("expan") ||
    s.pillar?.toLowerCase().includes("geo") ||
    s.type?.toLowerCase().includes("expansion")
  );

  return (
    <div id="company-profile-top" className="space-y-4">
      <CompetitorDetailSectionBoundary section="Competitor header">
        <CompetitorDetailHeader
          competitor={competitor}
          intelligence={intelligence}
          onRefreshSuccess={handleRefreshSuccess}
          onExportReport={exportReport}
          onFinancials={() => navigate("financials")}
          seeded={seeded}
        />
      </CompetitorDetailSectionBoundary>

      {activeSection==="overview" && evidence}
      <CompetitorDetailSectionBoundary section="Data source status">
        <DataSourceStatus competitor={competitor} intelligence={intelligence} />
      </CompetitorDetailSectionBoundary>

      <div className="grid min-w-0 gap-4 2xl:grid-cols-[210px_minmax(0,1fr)]">
        <SectionNavbar slug={competitor.slug} activeSection={activeSection} onNavigate={navigate}/>
        <div className="min-w-0" key={activeSection}>
        {activeSection === "overview" && <SectionWrapper {...sectionProps("overview", "Overview", signalExport(safeSignals))}>
          <CompetitorDetailSectionBoundary section="Overview">
            <OverviewSection intelligence={{ ...intelligence, signals: safeSignals }} competitor={competitor} onNavigate={navigate} />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {activeSection === "governance" && <SectionWrapper
          {...sectionProps("governance", "Governance")}
          badge={intelligence.governance
            ? (intelligence.governance.boardMembers?.length ?? 0) + (intelligence.governance.executives?.length ?? 0) + (intelligence.governance.shareholders?.length ?? 0)
            : undefined}
          onExport={intelligence.governance ? () => exportSectionAsPDF("governance", "Governance", intelligence.governance, competitor, intelligence.isMock) : undefined}
        >
          {intelligence.governance ? (
            <CompetitorDetailSectionBoundary section="Governance">
              <GovernanceSection
                governance={intelligence.governance}
                competitorName={competitor.name}
                isMock={intelligence.isMock}
                onCommentItem={(itemId) => setCommentsDrawer({ open: true, section: "governance", itemId })}
              />
            </CompetitorDetailSectionBoundary>
          ) : (
            <GenericSection
              id="governance"
              label="Governance"
              signals={[]}
              pillarFilter="governance"
              configured={!!competitor.scrapingUrls?.governance}
              isMock={false}
            />
          )}
        </SectionWrapper>}

        {/* News — live events joined with article titles, sources and URLs */}
        {activeSection === "news" && <SectionWrapper {...sectionProps("news", "News & Intelligence", signalExport(resolvedNewsSignals))}>
          <div className="mb-3 flex justify-end"><Link href={companyWorkspaceHref("news", competitor)} className="inline-flex min-h-9 items-center rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-brand-primary hover:bg-surface-muted">Show all news →</Link></div>
          <CompetitorDetailSectionBoundary section="News & Intelligence">
            <GenericSection
              id="news"
              label="News & Intelligence"
              signals={resolvedNewsSignals}
              selectedItemId={requestedSection === "news" ? selectedDevelopmentId : null}
              pillarFilter="news"
              configured={intelligence.sectionStatus.news !== "not_configured"}
              isMock={intelligence.isMock && newsSignals.length > 0}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {activeSection === "ma" && <SectionWrapper {...sectionProps("ma", "M&A", signalExport(resolvedMaSignals))}>
          <CompetitorDetailSectionBoundary section="M&A">
            <GenericSection
              id="ma"
              label="M&A"
              signals={resolvedMaSignals}
              selectedItemId={requestedSection === "ma" ? selectedDevelopmentId : null}
              pillarFilter="m&a"
              configured={safeSignals.length > 0}
              isMock={intelligence.isMock}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {activeSection === "linkedin" && <SectionWrapper {...sectionProps("linkedin", "LinkedIn Intelligence")}>
          <CompetitorDetailSectionBoundary section="LinkedIn intelligence">
            <LinkedInSection
              competitorId={competitor.id}
              competitorName={competitor.name}
              organizationId={organizationId}
              sourceUrl={competitor.scrapingUrls?.linkedin?.jobsUrl ?? competitor.scrapingUrls?.linkedin?.companyUrl}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {activeSection === "social" && <SectionWrapper {...sectionProps("social", "Digital & Social Intelligence")}>
          <CompetitorDetailSectionBoundary section="Digital and social intelligence">
            <SocialIntelligenceSection
              competitorId={competitor.id}
              competitorName={competitor.name}
              selectedRecordId={requestedSection === "social" ? selectedRecordId : null}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {/* Hiring — LIVE from hiring_jobs table */}
        {activeSection === "hiring" && <SectionWrapper {...sectionProps("hiring", "Hiring Intelligence")}>
          <div className="mb-3 flex justify-end"><Link href={companyWorkspaceHref("hiring", competitor)} className="inline-flex min-h-9 items-center rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-brand-primary hover:bg-surface-muted">Show all hiring →</Link></div>
          <CompetitorDetailSectionBoundary section="Hiring intelligence">
            <HiringSection
              workspaceHref={companyWorkspaceHref("hiring", competitor)}
              competitorId={competitor.id}
              competitorName={competitor.name}
              organizationId={organizationId}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {/* Technology — LIVE from technology_assets/detections */}
        {activeSection === "technology" && <SectionWrapper {...sectionProps("technology", "Technology Stack")}>
          <CompetitorDetailSectionBoundary section="Technology stack">
            <TechnologySection
              competitorId={competitor.id}
              competitorName={competitor.name}
              organizationId={organizationId}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {activeSection === "expansion" && <SectionWrapper {...sectionProps("expansion", "Expansion", signalExport(expansionSignals))}>
          <CompetitorDetailSectionBoundary section="Expansion">
            <GenericSection
              id="expansion"
              label="Expansion"
              signals={expansionSignals}
              pillarFilter="expansion"
              configured={safeSignals.length > 0}
              isMock={intelligence.isMock}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {activeSection === "financials" && <SectionWrapper {...sectionProps("financials", "Financials")}>
          <CompetitorDetailSectionBoundary section="Financials">
            <FinancialsSection
              competitorSlug={competitor.slug}
              competitorName={competitor.name}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>}

        {activeSection === "reports" && <SectionWrapper {...sectionProps("reports", "Reports")}>
          <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <FileText size={28} className="mb-4 text-brand-primary"/>
            <h3 className="text-lg font-bold text-foreground">Company intelligence report</h3>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">Export the company profile, available governance records and recorded development signals as a PDF. Sample intelligence is labelled in the report.</p>
            <button onClick={exportReport} className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary px-4 text-sm font-semibold text-white"><Download size={16}/> Download PDF</button>
            <Link href="/financials" className="ml-4 inline-block py-3 text-sm font-semibold text-brand-primary">Financial intelligence hub</Link>
          </div>
        </SectionWrapper>}
        </div>
      </div>

      {/* Collaboration overlays */}
      {delegateDialog.open && (
        <DelegateDialog
          competitorId={competitor.id}
          competitorName={competitor.name}
          sectionType={delegateDialog.section}
          onClose={() => setDelegateDialog({ open: false, section: "" })}
        />
      )}
      {chatDrawer.open && (
        <ChatDrawer
          competitorId={competitor.id}
          competitorName={competitor.name}
          sectionType={chatDrawer.section}
          onClose={() => setChatDrawer({ open: false, section: "" })}
        />
      )}
      {commentsDrawer.open && (
        <CommentsDrawer
          competitorId={competitor.id}
          competitorName={competitor.name}
          sectionType={commentsDrawer.section}
          itemId={commentsDrawer.itemId}
          onClose={() => setCommentsDrawer({ open: false, section: "" })}
        />
      )}
    </div>
  );
}
