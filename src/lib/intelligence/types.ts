// ── Intelligence Data Models ──────────────────────────────────────────────────
// Defines the normalized intelligence shapes consumed by all UI components.
// The frontend never reads raw crawler JSON; it always receives these types
// from the intelligence service (mock in Stage 1, API in Stage 3+).
//
// Re-uses IntelligenceSignal from @/lib/types (existing, unchanged).

import type { IntelligenceSignal } from "@/lib/types";

// ── Importance & Highlight ────────────────────────────────────────────────────

export type IntelligenceImportance = "critical" | "high" | "medium" | "normal";

export type IntelligenceSignalType =
  | "new"
  | "change"
  | "risk"
  | "opportunity"
  | "watch"
  | "positive"
  | "negative";

export type HighlightMetadata = {
  importance: IntelligenceImportance;
  signalType?: IntelligenceSignalType;
  /** Human-readable reason shown in a tooltip, e.g. "New appointment — demo" */
  reason?: string;
};

// ── Source / Evidence ─────────────────────────────────────────────────────────

export type IntelligenceSourceType =
  | "annual_report"
  | "company_website"
  | "press_release"
  | "regulatory"
  | "news"
  | "linkedin"
  | "demo"; // Marks synthetic/illustrative demo records — no real provenance

export type IntelligenceSource = {
  id: string;
  title: string;
  /** Absent on demo records and unverified records. Never fabricated. */
  url?: string;
  type: IntelligenceSourceType;
  /** Absent on demo records. Never fabricated. */
  publishedAt?: string;
  /** Verbatim text extracted from the source. Absent on demo records. */
  extractedEvidence?: string;
};

// ── Governance ────────────────────────────────────────────────────────────────

export type GovernancePerson = {
  id: string;
  name: string;
  role: string;
  /** e.g. "Non-executive", "Independent", "Executive" */
  subRole?: string;
  /** Year joined, e.g. "2021" */
  since?: string;
  nationality?: string;
  profileUrl?: string;
  highlight?: HighlightMetadata;
  source: IntelligenceSource;
};

export type GovernanceShareholder = {
  id: string;
  name: string;
  /** Ownership percentage, e.g. 14.34 */
  percentage: number;
  /** Previous percentage for trend indicator. Absent on demo records. */
  previousPercentage?: number;
  asOfDate?: string;
  highlight?: HighlightMetadata;
  source: IntelligenceSource;
};

export type GovernanceMetrics = {
  boardCount: number;
  executiveCount: number;
  csuiteCount: number;
  largestShareholder: string;
  /** Combined percentage of top 5 holders */
  ownershipConcentration: number;
};

export type GovernanceIntelligence = {
  boardMembers: GovernancePerson[];
  executives: GovernancePerson[];
  shareholders: GovernanceShareholder[];
  updatedAt: string;
  metrics: GovernanceMetrics;
};

// ── News ──────────────────────────────────────────────────────────────────────

export type NewsItem = {
  id: string;
  title: string;
  summary?: string;
  url?: string;
  publishedAt?: string;
  /** Provenance for the publication date; unknown values must not be displayed as source dates. */
  dateSource?: string;
  category: string;
  highlight?: HighlightMetadata;
  source: IntelligenceSource;
};

export type NewsIntelligence = {
  articles: NewsItem[];
  acquisitions: NewsItem[];
  announcements: NewsItem[];
  updatedAt: string;
};

// ── LinkedIn ──────────────────────────────────────────────────────────────────

export type LinkedInJob = {
  id: string;
  title: string;
  location?: string;
  postedAt?: string;
  url?: string;
};

export type LinkedInPost = {
  id: string;
  text: string;
  postedAt?: string;
  url?: string;
  likes?: number;
};

export type LinkedInIntelligence = {
  recentJobs: LinkedInJob[];
  recentPosts: LinkedInPost[];
  updatedAt: string;
};

// ── Status ────────────────────────────────────────────────────────────────────

export type IntelligenceStatus =
  | "available"      // Data is present (mock or real)
  | "pending"        // Sources configured, awaiting first crawl
  | "failed"         // Crawl attempted and failed
  | "not_configured"; // No scraping sources set up yet

// ── Top-Level ─────────────────────────────────────────────────────────────────

export type CompetitorIntelligence = {
  competitorId: string;
  /** Intelligence signals from the existing MOCK_INTELLIGENCE feed. */
  signals: IntelligenceSignal[];
  governance?: GovernanceIntelligence;
  news?: NewsIntelligence;
  linkedin?: LinkedInIntelligence;
  updatedAt: string;
  status: IntelligenceStatus;
  /**
   * true  = data is from mock/seed files (not a real backend).
   * false = data is from a real backend API (Stage 3+).
   * Components use this to decide whether to render MockDataBanner.
   */
  isMock: boolean;
  sectionStatus: {
    governance: IntelligenceStatus;
    news: IntelligenceStatus;
    linkedin: IntelligenceStatus;
  };
};
