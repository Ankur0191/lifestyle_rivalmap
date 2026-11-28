"use client";

import { useState, useEffect, useCallback } from "react";
import type { Competitor } from "@/lib/competitors/types";
import type { CompetitorIntelligence } from "@/lib/intelligence/types";
import { refreshCompetitorIntelligence } from "@/app/(app)/competitors/actions";
import { exportCompetitorReportAsPDF, exportSectionAsPDF } from "@/lib/export/exportUtils";

import CompetitorDetailHeader from "./CompetitorDetailHeader";
import CompetitorDetailSectionBoundary from "./CompetitorDetailSectionBoundary";
import DataSourceStatus from "./DataSourceStatus";
import SectionNavbar from "./SectionNavbar";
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

const SECTION_IDS = ["overview", "governance", "news", "ma", "linkedin", "social", "hiring", "technology", "expansion", "financials", "reports"];

type DialogState = { open: boolean; section: string };
type DrawerState = { open: boolean; section: string; itemId?: string };

type Props = {
  competitor: Competitor;
  initialIntelligence: CompetitorIntelligence;
  organizationId: string | null;
};

export default function CompetitorDetailClient({ competitor, initialIntelligence, organizationId }: Props) {
  const [intelligence, setIntelligence] = useState<CompetitorIntelligence>(initialIntelligence);
  const [activeSection, setActiveSection] = useState("overview");
  const [requestedSection, setRequestedSection] = useState<string | null>(null);
  const [selectedDevelopmentId, setSelectedDevelopmentId] = useState<string | null>(null);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SECTION_IDS.map(id => [id, true]))
  );

  const [delegateDialog, setDelegateDialog] = useState<DialogState>({ open: false, section: "" });
  const [chatDrawer, setChatDrawer] = useState<DrawerState>({ open: false, section: "" });
  const [commentsDrawer, setCommentsDrawer] = useState<DrawerState>({ open: false, section: "" });

  // Treat persisted JSON as untrusted input: a partial/legacy intelligence
  // payload should never crash the whole competitor detail route.
  const safeSignals: IntelligenceSignal[] = Array.isArray(intelligence.signals) ? intelligence.signals : [];
  const safeNewsArticles = Array.isArray(intelligence.news?.articles) ? intelligence.news.articles : null;

  const toggleSection = (id: string) =>
    setOpenSections(prev => ({ ...prev, [id]: !prev[id] }));

  const handleRefreshSuccess = useCallback(async () => {
    try {
      const fresh = await refreshCompetitorIntelligence(competitor.id);
      setIntelligence(fresh);
    } catch {
      // keep existing data
    }
  }, [competitor.id]);

  // Deep links from a pillar workspace can open the exact company section and record.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const section = params.get("section") || params.get("pillar");
    const developmentId = params.get("development");
    const recordId = params.get("record");
    if (section && SECTION_IDS.includes(section)) {
      setRequestedSection(section);
      setActiveSection(section);
      setOpenSections((previous) => ({ ...previous, [section]: true }));
      requestAnimationFrame(() => requestAnimationFrame(() => {
        document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }));
    }
    if (developmentId) setSelectedDevelopmentId(developmentId);
    if (recordId) setSelectedRecordId(recordId);
  }, []);

  // Scroll-spy
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
            if (typeof window !== "undefined") {
              window.history.replaceState(null, "", "#" + entry.target.id);
            }
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    SECTION_IDS.forEach(id => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const sectionProps = (id: string, label: string) => ({
    id,
    label,
    isOpen: openSections[id] ?? true,
    onToggle: () => toggleSection(id),
    onDelegate: () => setDelegateDialog({ open: true, section: id }),
    onChat: () => setChatDrawer({ open: true, section: id }),
    onComments: (itemId?: string) => setCommentsDrawer({ open: true, section: id, itemId }),
    onExport: () => exportSectionAsPDF(id, label, undefined, competitor, intelligence.isMock),
    competitorId: competitor.id,
    sectionType: id,
  });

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
    <>
      {/* Header */}
      <CompetitorDetailSectionBoundary section="Competitor header">
        <CompetitorDetailHeader
          competitor={competitor}
          intelligence={intelligence}
          onRefreshSuccess={handleRefreshSuccess}
          onExportReport={() => exportCompetitorReportAsPDF(competitor, intelligence)}
        />
      </CompetitorDetailSectionBoundary>

      <CompetitorDetailSectionBoundary section="Data source status">
        <DataSourceStatus competitor={competitor} intelligence={intelligence} />
      </CompetitorDetailSectionBoundary>

      {/* Section navigation */}
      <CompetitorDetailSectionBoundary section="Section navigation">
        <SectionNavbar activeSection={activeSection} />
      </CompetitorDetailSectionBoundary>

      {/* Content */}
      <div className="flex-1 px-6 lg:px-10 py-6 space-y-4">
        <SectionWrapper {...sectionProps("overview", "Overview")}>
          <CompetitorDetailSectionBoundary section="Overview">
            <OverviewSection intelligence={{ ...intelligence, signals: safeSignals }} competitor={competitor} />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        <SectionWrapper
          {...sectionProps("governance", "Governance")}
          badge={intelligence.governance
            ? intelligence.governance.boardMembers.length + intelligence.governance.executives.length + intelligence.governance.shareholders.length
            : undefined}
          onExport={() => exportSectionAsPDF("governance", "Governance", intelligence.governance, competitor, intelligence.isMock)}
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
              onConfigureSources={() => {}}
            />
          )}
        </SectionWrapper>

        {/* News — live events joined with article titles, sources and URLs */}
        <SectionWrapper {...sectionProps("news", "News & Intelligence")}>
          <CompetitorDetailSectionBoundary section="News & Intelligence">
            <GenericSection
              id="news"
              label="News & Intelligence"
              signals={resolvedNewsSignals}
              selectedItemId={requestedSection === "news" ? selectedDevelopmentId : null}
              pillarFilter="news"
              configured={intelligence.sectionStatus.news !== "not_configured"}
              isMock={intelligence.isMock && newsSignals.length > 0}
              onConfigureSources={() => {}}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        <SectionWrapper {...sectionProps("ma", "M&A")}>
          <CompetitorDetailSectionBoundary section="M&A">
            <GenericSection
              id="ma"
              label="M&A"
              signals={resolvedMaSignals}
              selectedItemId={requestedSection === "ma" ? selectedDevelopmentId : null}
              pillarFilter="m&a"
              configured={safeSignals.length > 0}
              isMock={intelligence.isMock}
              onConfigureSources={() => {}}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        <SectionWrapper {...sectionProps("linkedin", "LinkedIn Intelligence")}>
          <CompetitorDetailSectionBoundary section="LinkedIn intelligence">
            <LinkedInSection
              competitorId={competitor.id}
              competitorName={competitor.name}
              organizationId={organizationId}
              sourceUrl={competitor.scrapingUrls?.linkedin?.jobsUrl ?? competitor.scrapingUrls?.linkedin?.companyUrl}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        <SectionWrapper {...sectionProps("social", "Digital & Social Intelligence")}>
          <CompetitorDetailSectionBoundary section="Digital and social intelligence">
            <SocialIntelligenceSection
              competitorId={competitor.id}
              competitorName={competitor.name}
              selectedRecordId={selectedRecordId}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        {/* Hiring — LIVE from hiring_jobs table */}
        <SectionWrapper {...sectionProps("hiring", "Hiring Intelligence")}>
          <CompetitorDetailSectionBoundary section="Hiring intelligence">
            <HiringSection
              competitorId={competitor.id}
              competitorName={competitor.name}
              organizationId={organizationId}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        {/* Technology — LIVE from technology_assets/detections */}
        <SectionWrapper {...sectionProps("technology", "Technology Stack")}>
          <CompetitorDetailSectionBoundary section="Technology stack">
            <TechnologySection
              competitorId={competitor.id}
              competitorName={competitor.name}
              organizationId={organizationId}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        <SectionWrapper {...sectionProps("expansion", "Expansion")}>
          <CompetitorDetailSectionBoundary section="Expansion">
            <GenericSection
              id="expansion"
              label="Expansion"
              signals={expansionSignals}
              pillarFilter="expansion"
              configured={safeSignals.length > 0}
              isMock={intelligence.isMock}
              onConfigureSources={() => {}}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        <SectionWrapper {...sectionProps("financials", "Financials")}>
          <CompetitorDetailSectionBoundary section="Financials">
            <FinancialsSection
              competitorSlug={competitor.slug}
              competitorName={competitor.name}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>

        <SectionWrapper {...sectionProps("reports", "Reports")}>
          <CompetitorDetailSectionBoundary section="Reports">
            <GenericSection
              id="reports"
              label="Reports"
              signals={[]}
              pillarFilter="reports"
              configured={false}
              isMock={false}
              onConfigureSources={() => {}}
            />
          </CompetitorDetailSectionBoundary>
        </SectionWrapper>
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
    </>
  );
}
