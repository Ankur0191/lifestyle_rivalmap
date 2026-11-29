import type {
  CompetitorFinancials,
  FinancialDocumentRecord,
  FinancialFactRecord,
  FinancialIntelligencePayload,
  FinancialIntelligenceRaw,
  FinancialMetric,
  FinancialRatioRecord,
} from "./types";

type Row = Record<string, any>;

function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function dateValue(value: unknown): number {
  const parsed = value ? new Date(String(value)).getTime() : 0;
  return Number.isFinite(parsed) ? parsed : 0;
}

function periodPriority(period: unknown): number {
  switch (String(period ?? "").toLowerCase()) {
    case "annual": return 1;
    case "ttm": return 2;
    case "half_year": return 3;
    case "nine_month": return 4;
    case "quarterly": return 5;
    case "point_in_time": return 6;
    default: return 7;
  }
}

function factSort(a: Row, b: Row): number {
  return (
    periodPriority(a.period_type) - periodPriority(b.period_type) ||
    dateValue(b.period_end) - dateValue(a.period_end) ||
    Number(Boolean(b.is_reported)) - Number(Boolean(a.is_reported)) ||
    (asNumber(b.confidence_score) ?? 0) - (asNumber(a.confidence_score) ?? 0)
  );
}

function latestFact(facts: Row[], metricCode: string): Row | undefined {
  return facts
    .filter((fact) => fact.metric_code === metricCode && fact.validation_status !== "rejected")
    .sort(factSort)[0];
}

function latestRatio(ratios: Row[], metricCode: string): Row | undefined {
  return ratios
    .filter((ratio) => ratio.metric_code === metricCode)
    .sort((a, b) => dateValue(b.as_of_date ?? b.period_end) - dateValue(a.as_of_date ?? a.period_end))[0];
}

function toMillions(value: number, unit: string): number {
  const normalizedUnit = unit.toLowerCase();
  if (normalizedUnit.includes("billion")) return value * 1000;
  if (normalizedUnit.includes("million")) return value;
  if (normalizedUnit.includes("thousand")) return value / 1000;
  if (["usd", "gbp", "eur", "chf", "nok", "currency"].includes(normalizedUnit)) return value / 1_000_000;
  return value;
}

function metricFromFact(fact: Row | undefined): FinancialMetric | null {
  if (!fact) return null;
  const value = asNumber(fact.numeric_value);
  if (value === null) return null;
  const unit = String(fact.unit ?? "");
  if (unit.includes("per_share")) {
    return {
      value,
      unit: "per_share",
      currency: fact.currency_code ?? fact.original_currency ?? unit.split("_")[0].toUpperCase(),
      period: fact.fiscal_period ?? null,
    };
  }
  if (unit === "employees" || unit === "count" || unit === "shares" || unit.includes("employees")) {
    return { value, unit: "count", period: fact.fiscal_period ?? null };
  }
  return {
    value: toMillions(value, unit),
    unit: "million",
    currency: fact.currency_code ?? fact.original_currency ?? undefined,
    period: fact.fiscal_period ?? null,
  };
}

function ratioValue(ratios: Row[], code: string): number | null {
  const ratio = latestRatio(ratios, code);
  return asNumber(ratio?.numeric_value);
}

function textValue(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function buildFact(row: Row, sourceById: Map<string, Row>): FinancialFactRecord {
  const source = sourceById.get(String(row.source_id ?? ""));
  const metadata = asObject(row.metadata);
  return {
    id: String(row.id),
    metric_code: String(row.metric_code ?? ""),
    metric_name: String(row.metric_name ?? row.metric_code ?? "Financial metric"),
    numeric_value: asNumber(row.numeric_value),
    text_value: textValue(row.text_value),
    unit: String(row.unit ?? ""),
    currency_code: textValue(row.currency_code),
    period_type: String(row.period_type ?? ""),
    fiscal_year: asNumber(row.fiscal_year),
    fiscal_period: textValue(row.fiscal_period),
    period_start: textValue(row.period_start),
    period_end: textValue(row.period_end),
    is_reported: Boolean(row.is_reported),
    validation_status: String(row.validation_status ?? "pending"),
    confidence_score: asNumber(row.confidence_score),
    source_section: textValue(row.source_section),
    metadata,
    source_url: textValue(metadata.source_url) ?? textValue(source?.source_url),
    source_name: textValue(source?.source_name),
  };
}

function buildRatio(row: Row): FinancialRatioRecord {
  return {
    id: String(row.id),
    metric_code: String(row.metric_code ?? ""),
    numeric_value: asNumber(row.numeric_value),
    unit: String(row.unit ?? ""),
    period_type: String(row.period_type ?? ""),
    fiscal_year: asNumber(row.fiscal_year),
    fiscal_period: textValue(row.fiscal_period),
    as_of_date: textValue(row.as_of_date),
    calculation_status: String(row.calculation_status ?? "unavailable"),
    confidence_score: asNumber(row.confidence_score),
    data_completeness_score: asNumber(row.data_completeness_score),
    metadata: asObject(row.metadata),
  };
}

function buildDocument(row: Row, sourceById: Map<string, Row>): FinancialDocumentRecord {
  const source = sourceById.get(String(row.source_id ?? ""));
  return {
    id: String(row.id),
    title: String(row.title ?? "Financial disclosure"),
    canonical_url: String(row.canonical_url ?? ""),
    document_type: String(row.document_type ?? "other"),
    publisher: textValue(row.publisher),
    document_date: textValue(row.document_date),
    fiscal_year: asNumber(row.fiscal_year),
    fiscal_period: textValue(row.fiscal_period),
    extraction_status: String(row.extraction_status ?? "discovered"),
    metadata: asObject(row.metadata),
    trust_level: textValue(source?.trust_level),
    source_type: textValue(source?.source_type),
  };
}

function bestSource(
  docs: FinancialDocumentRecord[],
  facts: FinancialFactRecord[],
): { type: string; url: string; verified: boolean; note?: string } {
  const primaryDoc = docs.find((doc) => doc.trust_level === "primary" && doc.extraction_status !== "failed");
  const anyDoc = primaryDoc ?? docs.find((doc) => doc.canonical_url);
  const factSource = facts.find((fact) => fact.source_url);
  const url = anyDoc?.canonical_url ?? factSource?.source_url ?? "";
  const verified = Boolean(primaryDoc || facts.some((fact) => fact.is_reported && fact.validation_status === "validated"));
  return {
    type: anyDoc?.document_type?.replace(/_/g, " ") ?? (url ? "public disclosure" : "coverage review"),
    url,
    verified,
    note: undefined,
  };
}

export function mapFinancialIntelligence(raw: FinancialIntelligenceRaw): FinancialIntelligencePayload {
  const sourceById = new Map<string, Row>(raw.sources.map((source) => [String(source.id), source]));
  const providers: CompetitorFinancials[] = raw.competitors.map((company) => {
    const id = String(company.id);
    const companyFacts = raw.facts.filter((fact) => String(fact.competitor_id) === id);
    const companyRatios = raw.ratios.filter((ratio) => String(ratio.competitor_id) === id);
    const companyDocs = raw.documents
      .filter((doc) => String(doc.competitor_id) === id)
      .map((doc) => buildDocument(doc, sourceById))
      .sort((a, b) => dateValue(b.document_date) - dateValue(a.document_date));
    const factRecords = companyFacts.map((fact) => buildFact(fact, sourceById));
    const ratioRecords = companyRatios.map(buildRatio);
    const profile = raw.profiles.find((item) => String(item.competitor_id) === id);
    const profileConfig = asObject(profile?.profile_config);
    const employeeFact = latestFact(companyFacts, "employee_count");
    const employeeRangeFact = latestFact(companyFacts, "employee_count_range");
    const contingentFact = latestFact(companyFacts, "contingent_worker_count");
    const employeeSourceUrl = employeeFact?.metadata
      ? textValue(asObject(employeeFact.metadata).source_url)
      : null;
    const employeeBasis = employeeFact
      ? textValue(asObject(employeeFact.metadata).basis_note)
      : employeeRangeFact
        ? textValue(asObject(employeeRangeFact.metadata).basis_note)
        : null;
    const employeeAsOf = employeeFact?.period_end ?? employeeRangeFact?.period_end ?? null;
    const source = bestSource(companyDocs, factRecords);
    const profileNotes = textValue(profileConfig.notes) ?? textValue(profileConfig.financial_risk);
    if (!source.url && employeeSourceUrl) source.url = employeeSourceUrl;
    if (!source.verified && employeeFact?.is_reported) source.verified = true;

    const activeJobs = raw.careerJobs.filter((job) => String(job.company_id) === id && Boolean(job.is_active)).length;
    const marketCap = metricFromFact(latestFact(companyFacts, "market_cap"));
    const sharePrice = metricFromFact(latestFact(companyFacts, "share_price"));
    const margin = latestRatio(companyRatios, "operating_profit_margin") ??
      latestRatio(companyRatios, "ebitda_margin") ??
      latestRatio(companyRatios, "gross_profit_margin");

    const highlightSignals = raw.signals
      .filter((signal) => String(signal.competitor_id) === id)
      .map((signal) => textValue(signal.signal_summary) ?? textValue(signal.signal_title))
      .filter((value): value is string => Boolean(value));
    const highlightCommentary = raw.commentary
      .filter((item) => String(item.competitor_id) === id)
      .map((item) => textValue(item.statement))
      .filter((value): value is string => Boolean(value));

    const ratio = (code: string) => ratioValue(companyRatios, code);
    const getMetric = (code: string) => metricFromFact(latestFact(companyFacts, code));
    const revenueFact = latestFact(companyFacts, "revenue");
    const revenuePeriod = textValue(revenueFact?.fiscal_period) ?? "Latest available";

    const highlights = [
      ...highlightSignals,
      ...highlightCommentary,
    ];
    if (profileNotes) highlights.push(profileNotes);

    return {
      id,
      slug: String(company.slug ?? id),
      name: String(company.name ?? "Provider"),
      description: String(company.description ?? ""),
      domain: textValue(company.domain),
      providerType: String(company.provider_type ?? "competitor"),
      period: revenuePeriod,
      revenue: getMetric("revenue"),
      revenueGrowth: ratio("revenue_growth_yoy"),
      organicGrowth: null,
      revenueGrowthConstantCurrency: null,
      adjustedOperatingProfit: getMetric("adjusted_operating_profit"),
      adjustedOperatingMargin: ratio("adjusted_operating_profit_margin"),
      operatingProfit: getMetric("operating_income"),
      ebit: getMetric("ebit"),
      ebitMargin: ratio("operating_profit_margin"),
      ebitda: getMetric("ebitda"),
      ebitdaMargin: ratio("ebitda_margin"),
      adjustedEbitda: getMetric("adjusted_ebitda"),
      adjustedEbitdaMargin: ratio("adjusted_ebitda_margin"),
      netProfit: getMetric("net_income"),
      netProfitAttributable: getMetric("net_income_attributable"),
      operatingCashFlow: getMetric("operating_cash_flow"),
      freeCashFlow: getMetric("free_cash_flow"),
      adjustedFreeCashFlow: getMetric("adjusted_free_cash_flow"),
      netCapex: getMetric("net_capex"),
      capex: getMetric("capital_expenditure"),
      netDebt: getMetric("net_debt"),
      netFinancialDebt: getMetric("net_financial_debt"),
      employees: asNumber(employeeFact?.numeric_value),
      employeeRange: textValue(employeeRangeFact?.text_value),
      employeeBasis,
      employeeAsOf,
      contingentWorkers: asNumber(contingentFact?.numeric_value),
      activeJobs,
      listingStatus: String(profile?.listing_status ?? "unknown"),
      ticker: textValue(profile?.ticker),
      reportingCurrency: textValue(profile?.reporting_currency),
      source,
      highlights,
      facts: factRecords.sort((a, b) => dateValue(b.period_end) - dateValue(a.period_end)),
      ratios: ratioRecords.sort((a, b) => dateValue(b.as_of_date) - dateValue(a.as_of_date)),
      documents: companyDocs,
      trailingPe: ratio("pe_ratio"),
      forwardPe: ratio("forward_pe_ratio"),
      marketCap,
      sharePrice,
      profileNotes,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  return {
    organizationId: raw.organizationId,
    organizationName: raw.organizationName,
    providers,
    generatedAt: raw.generatedAt,
    sourceCounts: {
      documents: raw.documents.length,
      facts: raw.facts.length,
      ratios: raw.ratios.length,
      signals: raw.signals.length,
      careerJobs: raw.careerJobs.length,
    },
  };
}
