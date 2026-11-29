/**
 * Live financial intelligence types shared by the Financials hub and provider detail views.
 * Monetary metrics are normalized to millions of the original reporting currency for charting.
 */
export interface FinancialMetric {
  value: number | null;
  unit: "million" | "count" | "per_share";
  currency?: string;
  period?: string | null;
}

export interface FinancialSource {
  type: string;
  url: string;
  verified: boolean;
  note?: string;
}

export interface FinancialFactRecord {
  id: string;
  metric_code: string;
  metric_name: string;
  numeric_value: number | null;
  text_value: string | null;
  unit: string;
  currency_code: string | null;
  period_type: string;
  fiscal_year: number | null;
  fiscal_period: string | null;
  period_start: string | null;
  period_end: string | null;
  is_reported: boolean;
  validation_status: string;
  confidence_score: number | null;
  source_section: string | null;
  metadata: Record<string, unknown>;
  source_url: string | null;
  source_name: string | null;
}

export interface FinancialRatioRecord {
  id: string;
  metric_code: string;
  numeric_value: number | null;
  unit: string;
  period_type: string;
  fiscal_year: number | null;
  fiscal_period: string | null;
  as_of_date: string | null;
  calculation_status: string;
  confidence_score: number | null;
  data_completeness_score: number | null;
  metadata: Record<string, unknown>;
}

export interface FinancialDocumentRecord {
  id: string;
  title: string;
  canonical_url: string;
  document_type: string;
  publisher: string | null;
  document_date: string | null;
  fiscal_year: number | null;
  fiscal_period: string | null;
  extraction_status: string;
  metadata: Record<string, unknown>;
  trust_level: string | null;
  source_type: string | null;
}

export interface CompetitorFinancials {
  id: string;
  slug: string;
  name: string;
  description: string;
  domain: string | null;
  providerType: string;
  period: string;
  revenue: FinancialMetric | null;
  revenueGrowth: number | null;
  organicGrowth: number | null;
  revenueGrowthConstantCurrency: number | null;
  adjustedOperatingProfit: FinancialMetric | null;
  adjustedOperatingMargin: number | null;
  operatingProfit: FinancialMetric | null;
  ebit: FinancialMetric | null;
  ebitMargin: number | null;
  ebitda: FinancialMetric | null;
  ebitdaMargin: number | null;
  adjustedEbitda: FinancialMetric | null;
  adjustedEbitdaMargin: number | null;
  netProfit: FinancialMetric | null;
  netProfitAttributable: FinancialMetric | null;
  operatingCashFlow: FinancialMetric | null;
  freeCashFlow: FinancialMetric | null;
  adjustedFreeCashFlow: FinancialMetric | null;
  netCapex: FinancialMetric | null;
  capex: FinancialMetric | null;
  netDebt: FinancialMetric | null;
  netFinancialDebt: FinancialMetric | null;
  employees: number | null;
  employeeRange: string | null;
  employeeBasis: string | null;
  employeeAsOf: string | null;
  contingentWorkers: number | null;
  activeJobs: number;
  listingStatus: string;
  ticker: string | null;
  reportingCurrency: string | null;
  source: FinancialSource;
  highlights: string[];
  facts: FinancialFactRecord[];
  ratios: FinancialRatioRecord[];
  documents: FinancialDocumentRecord[];
  trailingPe: number | null;
  forwardPe: number | null;
  marketCap: FinancialMetric | null;
  sharePrice: FinancialMetric | null;
  profileNotes: string | null;
}

export interface FinancialIntelligencePayload {
  organizationId: string;
  organizationName: string;
  providers: CompetitorFinancials[];
  generatedAt: string;
  sourceCounts: {
    documents: number;
    facts: number;
    ratios: number;
    signals: number;
    careerJobs: number;
  };
}

export interface FinancialIntelligenceRaw {
  organizationId: string;
  organizationName: string;
  competitors: Record<string, any>[];
  profiles: Record<string, any>[];
  facts: Record<string, any>[];
  ratios: Record<string, any>[];
  documents: Record<string, any>[];
  sources: Record<string, any>[];
  signals: Record<string, any>[];
  commentary: Record<string, any>[];
  guidance: Record<string, any>[];
  segments: Record<string, any>[];
  careerJobs: Record<string, any>[];
  generatedAt: string;
}
