// ── Competitor Entity Types ──────────────────────────────────────────────────
// Single source of truth for the Competitor entity.
// All other files import from here; mockCompetitors.ts re-exports for compat.
//
// STAGE 3: these types map 1-to-1 with the Supabase `competitors` table.
// snake_case ↔ camelCase translation happens in the repository layer.

export type CompetitorStatus = "tracked" | "recently-added" | "paused";
export type CompetitorProviderType = "competitor" | "partner" | "client" | "market_reference" | "supplier";

export type ScrapingUrls = {
  linkedin?: {
    companyUrl?: string;
    jobsUrl?: string;
    postsUrl?: string;
  };
  governance?: {
    boardUrls: string[];
    executiveUrls: string[];
    shareholderUrls: string[];
  };
  news?: {
    newsUrls: string[];
    acquisitionUrls: string[];
    announcementUrls: string[];
  };
  /** Financial / Investor-Relations source URLs for the financial engine */
  financial?: {
    /** Main IR/investor-relations page URLs */
    irUrls: string[];
    /** Annual report PDF or HTML URLs */
    annualReportUrls: string[];
    /** Quarterly results pages */
    quarterlyUrls: string[];
    /** SEC / regulatory filing pages */
    filingUrls: string[];
  };
};

export type Competitor = {
  id: string;
  name: string;
  slug: string;

  isPrimary?: boolean;
  accountRole?: string;
  providerType?: CompetitorProviderType;
  isTracked: boolean;
  status: CompetitorStatus;

  description: string;
  website?: string;

  /** Primary domain used as the scraping anchor. Required. */
  domain: string;

  /** Optional custom logo URL override. If absent, Logo.dev CDN is used via domain. */
  logo_url?: string | null;

  revenue?: string;
  revenueRaw?: number;   // billions EUR equivalent, for sorting
  employees?: string;
  employeesRaw?: number; // raw number for sorting

  growth?: string;
  growthRaw?: number;    // percentage, for sorting

  coreBusiness: string[];
  keyMarkets: string[];

  // Links to an IntelligenceSignal id — no intelligence data duplicated here
  latestSignalId?: string;

  addedAt?: string; // ISO date — used for "Recently Added" sort

  // Audit timestamps
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime

  /** Scraping source configuration. Empty object = not yet configured. */
  scrapingUrls: ScrapingUrls;

  /** External identifier that links this competitor to developments.company_id */
  externalId?: string;
};

/** Subset used for the "available to add" list (not yet tracked). */
export type UntrackableCompetitor = Pick<
  Competitor,
  "id" | "name" | "slug" | "description" | "coreBusiness" | "keyMarkets"
>;

/** Input shape for creating a new competitor via the Add form or repository. */
export type CreateCompetitorInput = {
  name: string;           // required
  domain: string;         // required
  description?: string;
  website?: string;
  revenue?: string;
  revenueRaw?: number;
  employees?: string;
  employeesRaw?: number;
  growth?: string;
  growthRaw?: number;
  coreBusiness?: string[];
  keyMarkets?: string[];
  scrapingUrls?: ScrapingUrls;
};

/** Input shape for partial updates via the Edit form or repository. */
export type UpdateCompetitorInput = Partial<CreateCompetitorInput>;
