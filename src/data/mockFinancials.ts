/**
 * Financial intelligence coverage for the Aspire Lifestyles competitive universe.
 *
 * No peer financial figures are seeded here. Concierge and private lifestyle
 * providers disclose at different levels and periods; populate each metric only
 * when an attributable filing, annual report or company disclosure is ingested.
 */
export interface FinancialMetric {
  value: number | null;
  unit: "million" | "billion" | "count";
  currency?: string;
}

export interface CompetitorFinancials {
  slug: string;
  name: string;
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
  source: {
    type: string;
    url: string;
    verified: boolean;
    note?: string;
  };
  highlights: string[];
}

const emptyMetrics = {
  revenue: null,
  revenueGrowth: null,
  organicGrowth: null,
  revenueGrowthConstantCurrency: null,
  adjustedOperatingProfit: null,
  adjustedOperatingMargin: null,
  operatingProfit: null,
  ebit: null,
  ebitMargin: null,
  ebitda: null,
  ebitdaMargin: null,
  adjustedEbitda: null,
  adjustedEbitdaMargin: null,
  netProfit: null,
  netProfitAttributable: null,
  operatingCashFlow: null,
  freeCashFlow: null,
  adjustedFreeCashFlow: null,
  netCapex: null,
  capex: null,
  netDebt: null,
  netFinancialDebt: null,
  employees: null,
} as const;

const providers = [
  ["aspire-lifestyles", "Aspire Lifestyles"],
  ["ten-technologies-group", "Ten Technologies Group"],
  ["john-paul", "John Paul"],
  ["quintessentially", "Quintessentially"],
  ["knightsbridge-circle", "Knightsbridge Circle"],
  ["one-concierge", "One Concierge"],
  ["collinson", "Collinson"],
  ["visa", "Visa"],
  ["mastercard", "Mastercard"],
  ["american-express", "American Express"],
  ["innerplace", "Innerplace"],
] as const;

export const FINANCIALS_2025: CompetitorFinancials[] = providers.map(([slug, name]) => ({
  slug,
  name,
  period: "Awaiting source verification",
  ...emptyMetrics,
  source: {
    type: "No verified financial source connected",
    url: "",
    verified: false,
    note: "Financial values are intentionally blank. Populate from attributable company filings or official disclosures.",
  },
  highlights: ["No verified financial records are connected for this provider."],
}));

export function getFinancialsBySlug(slug: string): CompetitorFinancials | undefined {
  return FINANCIALS_2025.find((financials) => financials.slug === slug);
}

export function formatMetric(metric: FinancialMetric | null, opts?: { decimals?: number }): string {
  if (!metric || metric.value === null) return "—";
  const decimals = opts?.decimals ?? 0;
  const symbol = CURRENCY_SYMBOLS[metric.currency ?? ""] ?? (metric.currency ? `${metric.currency} ` : "");
  const amount = metric.value >= 1000
    ? `${(metric.value / 1000).toFixed(1)}B`
    : `${metric.value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}M`;
  return `${symbol}${amount}`;
}

export function formatMillions(metric: FinancialMetric | null): string {
  if (!metric || metric.value === null) return "—";
  const symbol = CURRENCY_SYMBOLS[metric.currency ?? ""] ?? (metric.currency ? `${metric.currency} ` : "");
  return `${symbol}${metric.value.toLocaleString("en-US")}M`;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  EUR: "€",
  GBP: "£",
  USD: "$",
  CHF: "CHF ",
  NOK: "NOK ",
};
