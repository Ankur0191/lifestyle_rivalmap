/**
 * Shared formatting helpers for financial intelligence.
 * The actual records are loaded from the tenant-scoped Supabase financial tables.
 */
export type {
  FinancialMetric,
  FinancialSource,
  FinancialFactRecord,
  FinancialRatioRecord,
  FinancialDocumentRecord,
  CompetitorFinancials,
  FinancialIntelligencePayload,
} from "@/lib/financials/types";

import type { FinancialMetric, FinancialFactRecord } from "@/lib/financials/types";

const CURRENCY_SYMBOLS: Record<string, string> = {
  EUR: "€",
  GBP: "£",
  USD: "$",
  CHF: "CHF ",
  NOK: "NOK ",
};

export function formatMetric(metric: FinancialMetric | null, opts?: { decimals?: number }): string {
  if (!metric || metric.value === null || !Number.isFinite(metric.value)) return "—";
  if (metric.unit === "count") return metric.value.toLocaleString("en-US");
  const decimals = opts?.decimals ?? 1;
  const symbol = CURRENCY_SYMBOLS[metric.currency ?? ""] ?? (metric.currency ? metric.currency + " " : "");
  if (metric.unit === "per_share") return symbol + metric.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " / share";
  const amount = metric.value >= 1000
    ? (metric.value / 1000).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + "B"
    : metric.value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + "M";
  return symbol + amount;
}

export function formatMillions(metric: FinancialMetric | null): string {
  if (!metric || metric.value === null || !Number.isFinite(metric.value)) return "—";
  if (metric.unit === "count") return metric.value.toLocaleString("en-US");
  const symbol = CURRENCY_SYMBOLS[metric.currency ?? ""] ?? (metric.currency ? metric.currency + " " : "");
  if (metric.unit === "per_share") return symbol + metric.value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " / share";
  return symbol + metric.value.toLocaleString("en-US", { maximumFractionDigits: 2 }) + "M";
}

export function formatFinancialFact(fact: FinancialFactRecord): string {
  if (fact.numeric_value === null) return fact.text_value ?? "—";
  if (fact.unit === "employees" || fact.unit === "shares" || fact.unit === "count") {
    return fact.numeric_value.toLocaleString("en-US");
  }
  if (fact.unit.endsWith("_per_share")) {
    const currency = fact.currency_code ?? fact.unit.split("_")[0].toUpperCase();
    const symbol = CURRENCY_SYMBOLS[currency] ?? currency + " ";
    return symbol + fact.numeric_value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  const currency = fact.currency_code ? (CURRENCY_SYMBOLS[fact.currency_code] ?? fact.currency_code + " ") : "";
  if (fact.unit.includes("billion")) return currency + fact.numeric_value.toLocaleString("en-US", { maximumFractionDigits: 3 }) + "B";
  if (fact.unit.includes("million")) return currency + fact.numeric_value.toLocaleString("en-US", { maximumFractionDigits: 2 }) + "M";
  if (fact.unit.includes("thousand")) return currency + fact.numeric_value.toLocaleString("en-US", { maximumFractionDigits: 1 }) + "K";
  if (fact.unit === "multiple") return fact.numeric_value.toFixed(2) + "x";
  if (fact.unit === "percent") return fact.numeric_value.toFixed(2) + "%";
  return currency + fact.numeric_value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
