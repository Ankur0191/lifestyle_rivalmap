"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock3,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileText,
  Globe2,
  Handshake,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  Users,
  X,
  CircleDollarSign,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import { useOrgContext } from "@/lib/context/OrgContext";

// -----------------------------------------------------------------------------
// A real Business Model Canvas: live company evidence + workspace-owned edits.
// All automatically generated statements are tied to records queried from
// Supabase. Analyst edits are stored separately and never mutate intelligence.
// -----------------------------------------------------------------------------

type BlockId =
  | "key_partners"
  | "key_activities"
  | "key_resources"
  | "value_propositions"
  | "customer_relationships"
  | "channels"
  | "customer_segments"
  | "cost_structure"
  | "revenue_streams";

type CanvasItem = {
  id: string;
  text: string;
  source: string;
  sourceUrl?: string | null;
  tag?: string;
  publishedAt?: string | null;
};

type CanvasCustomizations = {
  version: 1;
  edits: Record<string, string>;
  removed: string[];
  added: Partial<Record<BlockId, CanvasItem[]>>;
};

type Competitor = {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  domain: string | null;
  description: string | null;
  website: string | null;
  is_primary: boolean;
  is_tracked: boolean;
  revenue: string | null;
  revenue_raw: number | null;
  employees: string | null;
  employees_raw: number | null;
  growth: string | null;
  core_business: string[] | null;
  key_markets: string[] | null;
  external_id: string | null;
};

type QueryResult = { rows: any[]; count: number; error: string | null };

type EvidenceBundle = {
  developments: QueryResult;
  newsEvents: QueryResult;
  newsArticles: QueryResult;
  financialFacts: QueryResult;
  financialSegments: QueryResult;
  financialGuidance: QueryResult;
  financialCommentary: QueryResult;
  jobs: QueryResult;
  assets: QueryResult;
  findings: QueryResult;
  facilities: QueryResult;
  equipment: QueryResult;
  executives: QueryResult;
  board: QueryResult;
  shareholders: QueryResult;
  notifications: QueryResult;
};

type BlockMeta = {
  id: BlockId;
  title: string;
  prompt: string;
  accent: string;
  icon: LucideIcon;
};

const BLOCKS: BlockMeta[] = [
  { id: "key_partners", title: "Key Partners", prompt: "Who helps this business deliver value?", accent: "#7C3AED", icon: Handshake },
  { id: "key_activities", title: "Key Activities", prompt: "What does the company do to deliver its promise?", accent: "#2563EB", icon: Activity },
  { id: "key_resources", title: "Key Resources", prompt: "Which people, assets and capabilities make it possible?", accent: "#0F766E", icon: Building2 },
  { id: "value_propositions", title: "Value Propositions", prompt: "What value does it promise customers?", accent: "#7C3AED", icon: Sparkles },
  { id: "customer_relationships", title: "Customer Relationships", prompt: "How does it acquire, serve and retain customers?", accent: "#D97706", icon: Users },
  { id: "channels", title: "Channels", prompt: "How does it reach and serve the market?", accent: "#0284C7", icon: Globe2 },
  { id: "customer_segments", title: "Customer Segments", prompt: "Who does the business serve?", accent: "#DB2777", icon: Target },
  { id: "cost_structure", title: "Cost Structure", prompt: "Which costs are explicitly recorded?", accent: "#DC2626", icon: CircleDollarSign },
  { id: "revenue_streams", title: "Revenue Streams", prompt: "How does it capture value and earn revenue?", accent: "#059669", icon: BarChart3 },
];

const EMPTY_CUSTOMIZATIONS: CanvasCustomizations = {
  version: 1,
  edits: {},
  removed: [],
  added: {},
};

const EMPTY_RESULT: QueryResult = { rows: [], count: 0, error: null };

function safeUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const normalized = value.trim();
  return /^https?:\/\//i.test(normalized) ? normalized : null;
}

function profileUrl(company: Competitor): string | null {
  const direct = safeUrl(company.website);
  if (direct) return direct;
  if (company.domain && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(company.domain)) {
    return "https://" + company.domain;
  }
  return null;
}

function asText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(asText).filter(Boolean).join(", ");
  if (typeof value === "object") return "";
  return String(value).trim();
}

function normalizedList(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.map(asText).filter(Boolean))];
}

function queryResult(result: any): QueryResult {
  if (!result) return { ...EMPTY_RESULT, error: "No response" };
  const rows = Array.isArray(result.data)
    ? result.data
    : result.data && typeof result.data === "object"
      ? [result.data]
      : [];
  return {
    rows,
    count: typeof result.count === "number" ? result.count : rows.length,
    error: result.error?.message ?? null,
  };
}

async function runQuery(query: any): Promise<QueryResult> {
  try {
    return queryResult(await query);
  } catch (error) {
    return {
      rows: [],
      count: 0,
      error: error instanceof Error ? error.message : "Unknown data-source error",
    };
  }
}

function makeItem(
  id: string,
  text: unknown,
  source: string,
  sourceUrl?: unknown,
  tag = "EVIDENCE",
  publishedAt?: unknown
): CanvasItem | null {
  const value = asText(text);
  if (!value) return null;
  return {
    id,
    text: value,
    source,
    sourceUrl: safeUrl(sourceUrl),
    tag,
    publishedAt: asText(publishedAt) || null,
  };
}

function addItem(
  target: CanvasItem[],
  id: string,
  text: unknown,
  source: string,
  sourceUrl?: unknown,
  tag = "EVIDENCE",
  publishedAt?: unknown
) {
  const next = makeItem(id, text, source, sourceUrl, tag, publishedAt);
  if (next && !target.some((item) => item.id === next.id)) target.push(next);
}

function formatMetric(value: unknown, unit?: unknown): string {
  const text = asText(value);
  if (!text) return "";
  const suffix = asText(unit);
  const numeric = Number(text);
  const display = Number.isFinite(numeric)
    ? new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(numeric)
    : text;
  return suffix ? display + " " + suffix : display;
}

function parseCustomizations(value: unknown): CanvasCustomizations {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...EMPTY_CUSTOMIZATIONS, edits: {}, removed: [], added: {} };
  }
  const raw = value as Partial<CanvasCustomizations>;
  const added: Partial<Record<BlockId, CanvasItem[]>> = {};
  for (const block of BLOCKS) {
    const list = raw.added?.[block.id];
    added[block.id] = Array.isArray(list)
      ? list.filter((entry): entry is CanvasItem => !!entry && typeof entry.id === "string" && typeof entry.text === "string")
      : [];
  }
  const edits = raw.edits && typeof raw.edits === "object" && !Array.isArray(raw.edits) ? raw.edits : {};
  const removed = Array.isArray(raw.removed) ? raw.removed.filter((id): id is string => typeof id === "string") : [];
  return { version: 1, edits: edits as Record<string, string>, removed, added };
}

function getRows(bundle: EvidenceBundle, key: keyof EvidenceBundle): any[] {
  return bundle[key]?.rows ?? [];
}

function getCount(bundle: EvidenceBundle, key: keyof EvidenceBundle): number {
  return bundle[key]?.count ?? getRows(bundle, key).length;
}

function buildCanvasBlocks(company: Competitor, bundle: EvidenceBundle): Record<BlockId, CanvasItem[]> {
  const blocks: Record<BlockId, CanvasItem[]> = {
    key_partners: [],
    key_activities: [],
    key_resources: [],
    value_propositions: [],
    customer_relationships: [],
    channels: [],
    customer_segments: [],
    cost_structure: [],
    revenue_streams: [],
  };

  const website = profileUrl(company);
  const businessLines = normalizedList(company.core_business);
  const markets = normalizedList(company.key_markets);
  const developments = getRows(bundle, "developments");
  const articleById = new Map<string, any>(getRows(bundle, "newsArticles").map((article: any) => [article.id, article]));
  const eventItems = getRows(bundle, "newsEvents").map((event: any) => {
    const article = articleById.get(event.article_id);
    return {
      ...event,
      title: event.title || article?.title,
      summary: event.summary || article?.content,
      source_title: article?.source_name || event.source_title || "News article",
      source_url: article?.article_url || event.source_url || null,
      published_at: article?.published_at || event.published_at || event.created_at,
      id: event.id || event.article_id,
    };
  });
  const eventsById = new Map<string, any>();
  [...developments, ...eventItems].forEach((event: any) => {
    const id = asText(event.id) || [event.company_id, event.title].join(":");
    if (!eventsById.has(id)) eventsById.set(id, event);
  });
  const events = [...eventsById.values()];
  const findings = getRows(bundle, "findings");
  const assets = getRows(bundle, "assets");
  const jobs = getRows(bundle, "jobs");
  const facilities = getRows(bundle, "facilities");
  const equipment = getRows(bundle, "equipment");
  const executives = getRows(bundle, "executives");
  const board = getRows(bundle, "board");
  const shareholders = getRows(bundle, "shareholders");
  const financialFacts = getRows(bundle, "financialFacts");
  const financialSegments = getRows(bundle, "financialSegments");
  const financialGuidance = getRows(bundle, "financialGuidance");
  const financialCommentary = getRows(bundle, "financialCommentary");
  const notifications = getRows(bundle, "notifications");

  const partnershipPattern = /partner|alliance|joint venture|acqui|merger|contract|supplier|collaborat|agreement|customer win|award|distribution deal/i;
  const relationshipPattern = /customer|client|contract|agreement|partner|renewal|service|support|account|customer win|award|loyalty|retention|demand/i;
  const valuePattern = /new service|new product|launch|expand|expansion|capabilit|certification|innovation|digital|sustainab|solution|accredit|regulatory|growth|results/i;
  const costPattern = /cost|expense|capex|opex|capital expenditure|operating expenditure|labor cost|personnel cost|research and development|r&d|investment spend/i;
  const revenuePattern = /revenue|sales|turnover|net sales|segment sales|organic growth|service income/i;

  // Key partners — only explicit relationship signals and identified suppliers.
  events.filter((row: any) => partnershipPattern.test([row.event_type, row.category, row.title, row.summary].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.key_partners,
      "event-partner:" + asText(row.id),
      asText(row.title) + (asText(row.summary) ? " — " + asText(row.summary).slice(0, 240) : ""),
      asText(row.source_title) || "Company news",
      row.source_url,
      "NEWS",
      row.published_at
    ));
  equipment.filter((row: any) => /supplier|partner|vendor|provided by|sourced from|manufacturer/i.test(asText(row.relationship)))
    .forEach((row: any) => addItem(
      blocks.key_partners,
      "equipment-partner:" + asText(row.id),
      [row.manufacturer, row.equipment_name, row.model, row.relationship].map(asText).filter(Boolean).join(" · "),
      "Industrial equipment inventory",
      row.source_url,
      "INDUSTRIAL"
    ));

  // Key activities — company-stated lines plus observed activity and hiring signals.
  businessLines.forEach((line, index) => addItem(blocks.key_activities, "profile-business:" + index, line, "Competitor profile", website, "PROFILE"));
  const activityFindings = findings.filter((row: any) => /digital|industrial|operational/i.test(asText(row.pillar)) || asText(row.operational_role));
  activityFindings.forEach((row: any) => addItem(
    blocks.key_activities,
    "finding-activity:" + asText(row.id),
    [row.item_name, row.operational_role, row.category, row.description].map(asText).filter(Boolean).join(" · "),
    asText(row.source_title) || "Technology / industrial intelligence",
    row.source_url,
    "FINDING",
    row.observed_at || row.created_at
  ));
  jobs.forEach((row: any) => addItem(
    blocks.key_activities,
    "job-activity:" + asText(row.id),
    "Hiring signal: " + asText(row.title) + [row.location, row.work_arrangement].map(asText).filter(Boolean).map((part: string) => " · " + part).join(""),
    asText(row.source_type) || "Hiring intelligence",
    row.canonical_url,
    "HIRING",
    row.posted_at || row.last_changed_at
  ));
  events.forEach((row: any) => {
    if (asText(row.business_line)) addItem(
      blocks.key_activities,
      "event-activity:" + asText(row.id),
      "Observed activity: " + asText(row.business_line),
      asText(row.source_title) || "Company news",
      row.source_url,
      "NEWS",
      row.published_at
    );
  });

  // Key resources — live counts and granular inventory, facilities and leadership.
  if (asText(company.employees)) addItem(blocks.key_resources, "resource-workforce", "Reported workforce: " + asText(company.employees), "Competitor profile", website, "PROFILE");
  addItem(
    blocks.key_resources,
    "resource-tech-count",
    formatMetric(getCount(bundle, "assets"), "active technology assets detected"),
    "Technology asset inventory",
    website,
    "LIVE COUNT"
  );
  addItem(
    blocks.key_resources,
    "resource-facility-count",
    formatMetric(getCount(bundle, "facilities"), "industrial facilities recorded"),
    "Industrial facility register",
    null,
    "LIVE COUNT"
  );
  addItem(
    blocks.key_resources,
    "resource-hiring-count",
    formatMetric(getCount(bundle, "jobs"), "active hiring records"),
    "Hiring intelligence",
    null,
    "LIVE COUNT"
  );
  addItem(
    blocks.key_resources,
    "resource-findings-count",
    formatMetric(getCount(bundle, "findings"), "technology / industrial findings"),
    "Cross-pillar intelligence",
    null,
    "LIVE COUNT"
  );
  executives.forEach((row: any) => addItem(
    blocks.key_resources,
    "executive:" + asText(row.id),
    [row.name, row.role, row.sub_role].map(asText).filter(Boolean).join(" · "),
    "Leadership register",
    row.profile_url,
    "LEADERSHIP"
  ));
  board.forEach((row: any) => addItem(
    blocks.key_resources,
    "board:" + asText(row.id),
    [row.name, row.role, row.sub_role].map(asText).filter(Boolean).join(" · "),
    "Board register",
    row.profile_url,
    "LEADERSHIP"
  ));
  shareholders.forEach((row: any) => addItem(
    blocks.key_resources,
    "shareholder:" + asText(row.id),
    [row.name, row.percentage !== null && row.percentage !== undefined ? asText(row.percentage) + "% ownership" : "", row.previous_percentage !== null && row.previous_percentage !== undefined ? "Previously " + asText(row.previous_percentage) + "%" : "", row.as_of_date ? "As of " + asText(row.as_of_date) : ""].map(asText).filter(Boolean).join(" · "),
    "Shareholder register",
    null,
    "GOVERNANCE",
    row.as_of_date
  ));
  assets.forEach((row: any) => addItem(
    blocks.key_resources,
    "asset:" + asText(row.id),
    [row.hostname, row.asset_type, row.environment].map(asText).filter(Boolean).join(" · "),
    "Technology asset",
    safeUrl(row.hostname) || null,
    "DIGITAL",
    row.last_seen_at
  ));
  facilities.forEach((row: any) => addItem(
    blocks.key_resources,
    "facility:" + asText(row.id),
    [row.canonical_name, row.facility_type, row.city, row.region, row.country].map(asText).filter(Boolean).join(" · "),
    asText(row.source_title) || "Industrial facility",
    row.source_url,
    "FACILITY",
    row.last_verified_at || row.last_seen_at
  ));
  equipment.forEach((row: any) => addItem(
    blocks.key_resources,
    "equipment:" + asText(row.id),
    [row.equipment_name, row.category, row.manufacturer, row.model, row.quantity ? "Quantity " + asText(row.quantity) : ""].map(asText).filter(Boolean).join(" · "),
    asText(row.relationship) ? "Equipment inventory · " + asText(row.relationship) : "Equipment inventory",
    row.source_url,
    "EQUIPMENT",
    row.last_verified_at || row.last_seen_at
  ));

  // Value propositions — source claims and product/service-related developments.
  if (asText(company.description)) addItem(blocks.value_propositions, "profile-description", asText(company.description), "Competitor profile", website, "PROFILE");
  events.filter((row: any) => valuePattern.test([row.event_type, row.category, row.title, row.summary].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.value_propositions,
      "event-value:" + asText(row.id),
      asText(row.title) + (asText(row.summary) ? " — " + asText(row.summary).slice(0, 260) : ""),
      asText(row.source_title) || "Company news",
      row.source_url,
      "NEWS",
      row.published_at
    ));
  findings.forEach((row: any) => addItem(
    blocks.value_propositions,
    "finding-value:" + asText(row.id),
    [row.item_name, row.description, row.manufacturer, row.model].map(asText).filter(Boolean).join(" · "),
    asText(row.source_title) || "Cross-pillar intelligence",
    row.source_url,
    "FINDING",
    row.observed_at || row.created_at
  ));

  // Customer relationships — observed customer, contract and retention evidence only.
  events.filter((row: any) => relationshipPattern.test([row.event_type, row.category, row.title, row.summary].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.customer_relationships,
      "event-relationship:" + asText(row.id),
      asText(row.title) + (asText(row.summary) ? " — " + asText(row.summary).slice(0, 240) : ""),
      asText(row.source_title) || "Company news",
      row.source_url,
      "NEWS",
      row.published_at
    ));
  financialCommentary.filter((row: any) => /customer|client|retention|demand|order|backlog|account|service quality/i.test([row.topic, row.subtopic, row.statement, row.business_area].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.customer_relationships,
      "financial-relationship:" + asText(row.id),
      [row.topic, row.subtopic, row.statement].map(asText).filter(Boolean).join(" · "),
      "Financial commentary",
      null,
      "FINANCIAL",
      row.fiscal_year
    ));
  notifications.filter((row: any) => relationshipPattern.test([row.event_type, row.title, row.summary, row.pillar].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.customer_relationships,
      "notification-relationship:" + asText(row.id),
      [row.title, row.summary].map(asText).filter(Boolean).join(" — "),
      "Intelligence notification",
      row.source_url,
      "SIGNAL",
      row.created_at
    ));

  // Channels — direct website plus documented geographic operating footprint.
  if (website) addItem(blocks.channels, "channel-website", "Official website: " + (company.domain || website), "Competitor profile", website, "PROFILE");
  const facilitiesByCountry = new Map<string, any[]>();
  facilities.forEach((row: any) => {
    const country = asText(row.country);
    if (!country) return;
    facilitiesByCountry.set(country, [...(facilitiesByCountry.get(country) ?? []), row]);
  });
  facilitiesByCountry.forEach((rows, country) => addItem(
    blocks.channels,
    "channel-country:" + country.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    country + " · " + rows.length + " recorded facilities",
    "Industrial facility register",
    rows.find((row: any) => safeUrl(row.source_url))?.source_url,
    "GEOGRAPHY"
  ));
  // Customer segments — declared markets, reported segmentations and observed lines.
  markets.forEach((market, index) => addItem(blocks.customer_segments, "market:" + index, market, "Competitor profile · key markets", website, "PROFILE"));
  financialSegments.forEach((row: any) => addItem(
    blocks.customer_segments,
    "segment:" + asText(row.id),
    [row.segment_name, row.segment_type, row.comparable_tic_category, row.fiscal_year ? "FY " + asText(row.fiscal_year) : ""].map(asText).filter(Boolean).join(" · "),
    "Financial segment register",
    null,
    "SEGMENT"
  ));
  const businessLineSignals = [...new Set(events.map((row: any) => asText(row.business_line)).filter(Boolean))];
  businessLineSignals.forEach((line, index) => addItem(blocks.customer_segments, "business-line:" + index, "Observed market / business line: " + line, "Company news and developments", null, "NEWS"));
  const facilityTypes = [...new Set(facilities.map((row: any) => asText(row.facility_type)).filter(Boolean))];
  facilityTypes.forEach((type, index) => addItem(blocks.customer_segments, "facility-type:" + index, "Served / operational footprint signal: " + type, "Industrial facility register", null, "FACILITY"));
  findings.filter((row: any) => asText(row.category)).forEach((row: any) => addItem(
    blocks.customer_segments,
    "finding-segment:" + asText(row.id),
    [row.category, row.operational_role, row.location].map(asText).filter(Boolean).join(" · "),
    asText(row.source_title) || "Cross-pillar intelligence",
    row.source_url,
    "FINDING"
  ));

  // Cost structure — do not infer cost percentages from hiring or facilities.
  financialFacts.filter((row: any) => costPattern.test([row.metric_code, row.metric_name, row.segment_name, row.source_section].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.cost_structure,
      "financial-cost:" + asText(row.id),
      [row.metric_name || row.metric_code, formatMetric(row.original_value_text || row.original_value || row.value, row.original_currency || row.unit), row.fiscal_year ? "FY " + asText(row.fiscal_year) : "", row.segment_name].map(asText).filter(Boolean).join(" · "),
      "Structured financial facts" + (row.source_page ? " · p. " + asText(row.source_page) : ""),
      null,
      "FINANCIAL",
      row.period_end || row.fiscal_year
    ));
  financialGuidance.filter((row: any) => costPattern.test([row.metric_code, row.guidance_text].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.cost_structure,
      "financial-cost-guidance:" + asText(row.id),
      [row.metric_code, row.guidance_text, row.target_value !== null && row.target_value !== undefined ? formatMetric(row.target_value, row.target_currency || row.target_unit) : "", row.fiscal_year ? "FY " + asText(row.fiscal_year) : ""].map(asText).filter(Boolean).join(" · "),
      "Financial guidance register",
      null,
      "GUIDANCE",
      row.announced_at
    ));
  financialCommentary.filter((row: any) => costPattern.test([row.topic, row.subtopic, row.statement, row.business_area].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.cost_structure,
      "financial-cost-commentary:" + asText(row.id),
      [row.topic, row.subtopic, row.statement].map(asText).filter(Boolean).join(" · "),
      "Financial commentary",
      null,
      "FINANCIAL",
      row.fiscal_year
    ));

  // Revenue streams — aggregate profile value is not a segment split.
  if (asText(company.revenue)) addItem(
    blocks.revenue_streams,
    "revenue-profile-total",
    "Reported aggregate company revenue: " + asText(company.revenue) + ". Segment-level split is only shown when separately recorded.",
    "Competitor profile",
    website,
    "AGGREGATE"
  );
  financialSegments.filter((row: any) => row.revenue !== null && row.revenue !== undefined)
    .forEach((row: any) => addItem(
      blocks.revenue_streams,
      "revenue-segment:" + asText(row.id),
      [row.segment_name, formatMetric(row.revenue, row.revenue_currency), row.revenue_growth !== null && row.revenue_growth !== undefined ? "Growth " + formatMetric(row.revenue_growth, "%") : "", row.fiscal_year ? "FY " + asText(row.fiscal_year) : ""].map(asText).filter(Boolean).join(" · "),
      "Financial segment register",
      null,
      "SEGMENT"
    ));
  financialFacts.filter((row: any) => revenuePattern.test([row.metric_code, row.metric_name].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.revenue_streams,
      "financial-revenue:" + asText(row.id),
      [row.metric_name || row.metric_code, formatMetric(row.original_value_text || row.original_value || row.value, row.original_currency || row.unit), row.segment_name, row.fiscal_year ? "FY " + asText(row.fiscal_year) : "", row.validation_status ? "Validation: " + asText(row.validation_status) : ""].map(asText).filter(Boolean).join(" · "),
      "Structured financial facts" + (row.source_page ? " · p. " + asText(row.source_page) : ""),
      null,
      "FINANCIAL",
      row.period_end || row.fiscal_year
    ));
  financialGuidance.filter((row: any) => revenuePattern.test([row.metric_code, row.guidance_text].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.revenue_streams,
      "revenue-guidance:" + asText(row.id),
      [row.metric_code, row.guidance_text, row.target_value !== null && row.target_value !== undefined ? formatMetric(row.target_value, row.target_currency || row.target_unit) : "", row.fiscal_year ? "FY " + asText(row.fiscal_year) : ""].map(asText).filter(Boolean).join(" · "),
      "Financial guidance register",
      null,
      "GUIDANCE",
      row.announced_at
    ));
  events.filter((row: any) => /financial|revenue|sales|results|turnover/i.test([row.category, row.event_type, row.title].map(asText).join(" ")))
    .forEach((row: any) => addItem(
      blocks.revenue_streams,
      "revenue-news:" + asText(row.id),
      asText(row.title) + (asText(row.summary) ? " — " + asText(row.summary).slice(0, 230) : ""),
      asText(row.source_title) || "Company financial news",
      row.source_url,
      "NEWS",
      row.published_at
    ));

  return blocks;
}

function emptyBundle(): EvidenceBundle {
  return {
    developments: { ...EMPTY_RESULT },
    newsEvents: { ...EMPTY_RESULT },
    newsArticles: { ...EMPTY_RESULT },
    financialFacts: { ...EMPTY_RESULT },
    financialSegments: { ...EMPTY_RESULT },
    financialGuidance: { ...EMPTY_RESULT },
    financialCommentary: { ...EMPTY_RESULT },
    jobs: { ...EMPTY_RESULT },
    assets: { ...EMPTY_RESULT },
    findings: { ...EMPTY_RESULT },
    facilities: { ...EMPTY_RESULT },
    equipment: { ...EMPTY_RESULT },
    executives: { ...EMPTY_RESULT },
    board: { ...EMPTY_RESULT },
    shareholders: { ...EMPTY_RESULT },
    notifications: { ...EMPTY_RESULT },
  };
}

function CanvasBlock({
  block,
  items,
  totalCount,
  expanded,
  editingId,
  draftText,
  onDraftChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onAddNote,
  onRemoveItem,
  onToggleExpanded,
  isNewNote,
}: {
  block: BlockMeta;
  items: CanvasItem[];
  totalCount: number;
  expanded: boolean;
  editingId: string | null;
  draftText: string;
  onDraftChange: (value: string) => void;
  onStartEdit: (item: CanvasItem) => void;
  onSaveEdit: (item: CanvasItem) => void;
  onCancelEdit: (item: CanvasItem) => void;
  onAddNote: (blockId: BlockId) => void;
  onRemoveItem: (blockId: BlockId, item: CanvasItem) => void;
  onToggleExpanded: (blockId: BlockId) => void;
  isNewNote: boolean;
}) {
  const Icon = block.icon;
  const displayItems = expanded ? items : items.slice(0, 5);
  return (
    <section className="flex min-h-[220px] min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.035)]">
      <header className="flex items-start justify-between gap-2 border-b border-slate-100 px-3.5 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: block.accent + "14", color: block.accent }}>
            <Icon size={15} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <h3 className="text-[12px] font-extrabold leading-4 text-slate-900">{block.title}</h3>
            <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-400">{block.prompt}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <span className="rounded-full bg-slate-100 px-1.5 py-1 text-[9px] font-bold tabular-nums text-slate-500">{totalCount}</span>
          <button type="button" onClick={() => onAddNote(block.id)} title={"Add analyst note to " + block.title} aria-label={"Add analyst note to " + block.title} className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900">
            <Plus size={14} />
          </button>
        </div>
      </header>

      <div className={cn("flex-1 space-y-2 p-3.5", expanded ? "max-h-[560px] overflow-y-auto" : "overflow-hidden")}>
        {displayItems.length === 0 && (
          <div className="flex min-h-[90px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 px-3 py-5 text-center">
            <Database size={17} className="text-slate-300" />
            <p className="mt-2 text-[10px] font-semibold text-slate-500">No verified record in this block yet</p>
            <p className="mt-1 max-w-[220px] text-[10px] leading-4 text-slate-400">We leave gaps visible instead of inventing data. Add an analyst note to capture a hypothesis.</p>
          </div>
        )}
        {displayItems.map((item) => {
          const isEditing = editingId === item.id;
          return (
            <article key={item.id} className="group rounded-lg border border-slate-100 bg-slate-50/55 px-2.5 py-2.5 transition hover:border-slate-200 hover:bg-white">
              {isEditing ? (
                <div className="space-y-2">
                  <textarea
                    autoFocus
                    value={draftText}
                    onChange={(event) => onDraftChange(event.target.value)}
                    rows={3}
                    aria-label={"Edit " + block.title + " item"}
                    className="w-full resize-y rounded-md border border-slate-300 bg-white px-2.5 py-2 text-[11px] leading-4 text-slate-800 outline-none ring-violet-500/20 focus:border-violet-400 focus:ring-4"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button type="button" onClick={() => onCancelEdit(item)} className="rounded-md px-2 py-1 text-[10px] font-semibold text-slate-500 hover:bg-slate-100">Cancel</button>
                    <button type="button" onClick={() => onSaveEdit(item)} disabled={!draftText.trim()} className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1.5 text-[10px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"><Check size={12} /> Save edit</button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="whitespace-pre-wrap break-words text-[11px] font-medium leading-[1.55] text-slate-700">{item.text}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className={cn("rounded px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.07em]", item.tag === "NOTE" ? "bg-amber-50 text-amber-700" : "bg-white text-slate-400 ring-1 ring-slate-200")}>{item.tag || "EVIDENCE"}</span>
                    <span className="max-w-[145px] truncate text-[9px] font-medium text-slate-400" title={item.source}>{item.source}</span>
                    {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noreferrer" title="Open source evidence" className="inline-flex items-center gap-0.5 text-[9px] font-bold text-blue-600 hover:text-blue-800">Source <ExternalLink size={9} /></a>}
                    {item.publishedAt && <span className="inline-flex items-center gap-0.5 text-[9px] text-slate-300"><Clock3 size={9} />{formatDate(item.publishedAt)}</span>}
                    <span className="ml-auto flex items-center gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                      <button type="button" onClick={() => onStartEdit(item)} title="Edit canvas text" aria-label="Edit canvas text" className="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-violet-50 hover:text-violet-700"><Pencil size={11} /></button>
                      <button type="button" onClick={() => onRemoveItem(block.id, item)} title="Remove from canvas" aria-label="Remove from canvas" className="flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={11} /></button>
                    </span>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
      {items.length > 5 && (
        <button type="button" onClick={() => onToggleExpanded(block.id)} className="flex shrink-0 items-center justify-center gap-1 border-t border-slate-100 px-3 py-2 text-[10px] font-bold text-slate-500 hover:bg-slate-50 hover:text-slate-900">
          {expanded ? "Show fewer" : "Show all " + items.length + " records"}
          <ChevronDown size={12} className={cn("transition", expanded && "rotate-180")} />
        </button>
      )}
      {isNewNote && <span className="sr-only">New note is being edited.</span>}
    </section>
  );
}

function formatDate(value: unknown): string {
  const text = asText(value);
  if (!text) return "";
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function CanvasPage() {
  const { organizationId, userId } = useOrgContext();
  const supabaseRef = useRef<any>(null);
  if (!supabaseRef.current && SUPABASE_CONFIGURED) {
    try { supabaseRef.current = createClient() as any; } catch { supabaseRef.current = null; }
  }

  const [companies, setCompanies] = useState<Competitor[]>([]);
  const [activeCompanyId, setActiveCompanyId] = useState("");
  const [bundle, setBundle] = useState<EvidenceBundle | null>(null);
  const [customizations, setCustomizations] = useState<CanvasCustomizations>({ ...EMPTY_CUSTOMIZATIONS, edits: {}, removed: [], added: {} });
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(EMPTY_CUSTOMIZATIONS));
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceWarnings, setSourceWarnings] = useState<string[]>([]);
  const [toast, setToast] = useState<{ kind: "success" | "error" | "info"; message: string } | null>(null);
  const [expandedBlocks, setExpandedBlocks] = useState<Partial<Record<BlockId, boolean>>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingNewId, setEditingNewId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [taskOpen, setTaskOpen] = useState(false);
  const [taskBlock, setTaskBlock] = useState<BlockId>("value_propositions");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskPriority, setTaskPriority] = useState("medium");
  const [taskDueDate, setTaskDueDate] = useState("");

  const activeCompany = useMemo(
    () => companies.find((company) => company.id === activeCompanyId) ?? null,
    [companies, activeCompanyId]
  );

  const dirty = JSON.stringify(customizations) !== savedSnapshot;

  useEffect(() => {
    let cancelled = false;
    async function loadCompanies() {
      setLoadingCompanies(true);
      setError(null);
      if (!organizationId) {
        setCompanies([]);
        setLoadingCompanies(false);
        setError("No active workspace was resolved for this domain.");
        return;
      }
      if (!SUPABASE_CONFIGURED || !supabaseRef.current) {
        setCompanies([]);
        setLoadingCompanies(false);
        setError("Supabase is not configured in this deployment. Live canvas data is unavailable.");
        return;
      }
      const result = await runQuery(
        supabaseRef.current
          .from("competitors")
          .select("*")
          .eq("organization_id", organizationId)
          .order("is_primary", { ascending: false })
          .order("name", { ascending: true })
      );
      if (cancelled) return;
      if (result.error) {
        setError("Could not load competitors from Supabase: " + result.error);
        setCompanies([]);
      } else {
        const records = result.rows as Competitor[];
        setCompanies(records);
        setActiveCompanyId((previous) => records.some((company) => company.id === previous)
          ? previous
          : (records.find((company) => company.is_primary)?.id ?? records[0]?.id ?? ""));
      }
      setLoadingCompanies(false);
    }
    void loadCompanies();
    return () => { cancelled = true; };
  }, [organizationId]);

  useEffect(() => {
    let cancelled = false;
    async function loadEvidence() {
      if (!organizationId || !activeCompany || !supabaseRef.current) return;
      setLoadingEvidence(true);
      setSourceWarnings([]);
      setBundle(null);
      setCustomizations({ ...EMPTY_CUSTOMIZATIONS, edits: {}, removed: [], added: {} });
      setSavedSnapshot(JSON.stringify(EMPTY_CUSTOMIZATIONS));
      setEditingId(null);
      setEditingNewId(null);
      setExpandedBlocks({});
      const db = supabaseRef.current;
      const companyIds = [...new Set([activeCompany.slug, activeCompany.external_id].filter(Boolean))] as string[];
      const [developments, newsEvents, financialFacts, financialSegments, financialGuidance, financialCommentary, jobs, assets, findings, facilities, equipment, executives, board, shareholders, notifications] = await Promise.all([
        runQuery(db.from("developments").select("*", { count: "exact" }).in("company_id", companyIds.length ? companyIds : ["__no_company__"]).order("published_at", { ascending: false }).limit(500)),
        runQuery(db.from("news_events").select("*", { count: "exact" }).in("company_id", companyIds.length ? companyIds : ["__no_company__"]).order("created_at", { ascending: false }).limit(500)),
        runQuery(db.from("financial_facts").select("*", { count: "exact" }).eq("competitor_id", activeCompany.id).order("fiscal_year", { ascending: false }).limit(500)),
        runQuery(db.from("financial_segments").select("*", { count: "exact" }).eq("competitor_id", activeCompany.id).order("fiscal_year", { ascending: false }).limit(500)),
        runQuery(db.from("financial_guidance").select("*", { count: "exact" }).eq("competitor_id", activeCompany.id).order("announced_at", { ascending: false }).limit(300)),
        runQuery(db.from("financial_commentary").select("*", { count: "exact" }).eq("competitor_id", activeCompany.id).order("created_at", { ascending: false }).limit(500)),
        runQuery(db.from("hiring_jobs").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).eq("is_active", true).order("last_changed_at", { ascending: false }).limit(1000)),
        runQuery(db.from("technology_assets").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).eq("is_active", true).order("last_seen_at", { ascending: false }).limit(1000)),
        runQuery(db.from("technology_intelligence_findings").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).order("confidence", { ascending: false }).limit(1000)),
        runQuery(db.from("industrial_facilities").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).order("last_seen_at", { ascending: false }).limit(1000)),
        runQuery(db.from("industrial_equipment_inventory").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).order("last_seen_at", { ascending: false }).limit(1000)),
        runQuery(db.from("governance_executives").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).order("updated_at", { ascending: false }).limit(300)),
        runQuery(db.from("governance_board_members").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).order("updated_at", { ascending: false }).limit(300)),
        runQuery(db.from("governance_shareholders").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).order("updated_at", { ascending: false }).limit(300)),
        runQuery(db.from("intelligence_notifications").select("*", { count: "exact" }).eq("organization_id", organizationId).eq("competitor_id", activeCompany.id).order("created_at", { ascending: false }).limit(300)),
      ]);

      const articleIds = [...new Set(newsEvents.rows.map((row: any) => asText(row.article_id)).filter(Boolean))];
      const newsArticles = articleIds.length
        ? await runQuery(db.from("news_articles").select("*").in("id", articleIds).limit(1000))
        : { ...EMPTY_RESULT };

      const mergedDevelopments = new Map<string, any>();
      developments.rows.forEach((row: any) => mergedDevelopments.set(asText(row.id) || asText(row.title), row));
      if (mergedDevelopments.size === 0) {
        // Some legacy records were written against company_name rather than slug or external_id.
        const byName = await runQuery(db.from("developments").select("*", { count: "exact" }).eq("company_name", activeCompany.name).order("published_at", { ascending: false }).limit(500));
        byName.rows.forEach((row: any) => mergedDevelopments.set(asText(row.id) || asText(row.title), row));
        if (byName.error) setSourceWarnings((previous) => [...previous, "developments"]);
      }

      const results: EvidenceBundle = {
        developments: { ...developments, rows: [...mergedDevelopments.values()] },
        newsEvents,
        newsArticles,
        financialFacts,
        financialSegments,
        financialGuidance,
        financialCommentary,
        jobs,
        assets,
        findings,
        facilities,
        equipment,
        executives,
        board,
        shareholders,
        notifications,
      };
      if (cancelled) return;
      setBundle(results);
      const failed = Object.entries(results)
        .filter(([, value]) => value.error)
        .map(([key]) => key.replace(/[A-Z]/g, (letter) => " " + letter.toLowerCase()));
      setSourceWarnings(failed);
      setLoadingEvidence(false);

      const saved = await runQuery(
        db.from("business_model_canvases")
          .select("content, updated_at")
          .eq("organization_id", organizationId)
          .eq("competitor_id", activeCompany.id)
          .maybeSingle()
      );
      if (cancelled) return;
      if (saved.error && !/0 rows|multiple rows/i.test(saved.error)) {
        setSourceWarnings((previous) => [...previous, "saved canvas"]);
      }
      const normalized = parseCustomizations(saved.rows[0]?.content);
      setCustomizations(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
    }
    void loadEvidence();
    return () => { cancelled = true; };
  }, [organizationId, activeCompanyId, activeCompany]);

  const blockItems = useMemo(() => {
    if (!activeCompany || !bundle) return null;
    return buildCanvasBlocks(activeCompany, bundle);
  }, [activeCompany, bundle]);

  const visibleItems = useCallback((blockId: BlockId): CanvasItem[] => {
    if (!blockItems) return [];
    const base = blockItems[blockId]
      .filter((item) => !customizations.removed.includes(item.id))
      .map((item) => customizations.edits[item.id] !== undefined
        ? { ...item, text: customizations.edits[item.id] }
        : item);
    const added = (customizations.added[blockId] ?? [])
      .filter((item) => !customizations.removed.includes(item.id))
      .map((item) => customizations.edits[item.id] !== undefined
        ? { ...item, text: customizations.edits[item.id] }
        : item);
    return [...base, ...added].filter((item) => item.text.trim() || editingId === item.id);
  }, [blockItems, customizations, editingId]);

  const showToast = useCallback((kind: "success" | "error" | "info", message: string) => {
    setToast({ kind, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const startEdit = (item: CanvasItem) => {
    setEditingId(item.id);
    setEditingNewId(null);
    setDraftText(customizations.edits[item.id] ?? item.text);
  };

  const addNote = (blockId: BlockId) => {
    const id = "note-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    const note: CanvasItem = { id, text: "", source: "Analyst note", tag: "NOTE" };
    setCustomizations((previous) => ({
      ...previous,
      added: { ...previous.added, [blockId]: [...(previous.added[blockId] ?? []), note] },
    }));
    setEditingId(id);
    setEditingNewId(id);
    setDraftText("");
  };

  const saveEdit = (item: CanvasItem) => {
    const text = draftText.trim();
    if (!text) return;
    setCustomizations((previous) => ({
      ...previous,
      edits: { ...previous.edits, [item.id]: text },
    }));
    setEditingId(null);
    setEditingNewId(null);
    setDraftText("");
  };

  const cancelEdit = (item: CanvasItem) => {
    if (editingNewId === item.id) {
      setCustomizations((previous) => {
        const added = { ...previous.added };
        for (const key of Object.keys(added) as BlockId[]) {
          added[key] = (added[key] ?? []).filter((note) => note.id !== item.id);
        }
        const edits = { ...previous.edits };
        delete edits[item.id];
        return { ...previous, added, edits };
      });
    }
    setEditingId(null);
    setEditingNewId(null);
    setDraftText("");
  };

  const removeItem = (blockId: BlockId, item: CanvasItem) => {
    setCustomizations((previous) => {
      const added = { ...previous.added };
      const inAdded = (added[blockId] ?? []).some((note) => note.id === item.id);
      if (inAdded) added[blockId] = (added[blockId] ?? []).filter((note) => note.id !== item.id);
      const edits = { ...previous.edits };
      delete edits[item.id];
      const removed = inAdded ? previous.removed.filter((id) => id !== item.id) : [...new Set([...previous.removed, item.id])];
      return { ...previous, added, edits, removed };
    });
    if (editingId === item.id) {
      setEditingId(null);
      setEditingNewId(null);
    }
  };

  const saveCanvas = async () => {
    if (!organizationId || !activeCompany || !supabaseRef.current || saving) return;
    setSaving(true);
    setError(null);
    const result = await runQuery(
      supabaseRef.current.from("business_model_canvases").upsert({
        organization_id: organizationId,
        competitor_id: activeCompany.id,
        content: customizations,
        updated_by: userId || null,
      }, { onConflict: "organization_id,competitor_id" }).select("updated_at")
    );
    setSaving(false);
    if (result.error) {
      showToast("error", "Could not save canvas: " + result.error);
      return;
    }
    setSavedSnapshot(JSON.stringify(customizations));
    showToast("success", "Canvas changes saved to this workspace.");
  };

  const exportCanvas = () => {
    if (!activeCompany || !blockItems) return;
    const lines = [
      "# Business Model Canvas — " + activeCompany.name,
      "",
      "Generated from RivalMap Supabase intelligence. Analyst edits are marked as notes or customized wording.",
      "Exported: " + new Date().toLocaleString(),
      "",
      ...BLOCKS.flatMap((block) => {
        const items = visibleItems(block.id);
        return [
          "## " + block.title,
          "",
          ...(items.length
            ? items.map((item) => "- " + item.text + " *(Source: " + item.source + (item.sourceUrl ? " — " + item.sourceUrl : "") + ")*")
            : ["- No verified record found in the connected sources."]),
          "",
        ];
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = activeCompany.slug + "-business-model-canvas.md";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast("success", "Canvas exported as Markdown.");
  };

  const shareCanvas = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("success", "Canvas link copied. Workspace access controls still apply.");
    } catch {
      showToast("info", "Copy the page URL from your browser to share this workspace canvas.");
    }
  };

  const openTask = (blockId?: BlockId) => {
    const selectedBlock = blockId ?? taskBlock;
    const meta = BLOCKS.find((block) => block.id === selectedBlock);
    setTaskBlock(selectedBlock);
    setTaskTitle("Review " + (meta?.title ?? "canvas") + " — " + (activeCompany?.name ?? "competitor"));
    setTaskDescription("Review the source-backed evidence and record the next step for this business model block.");
    setTaskPriority("medium");
    setTaskDueDate("");
    setTaskOpen(true);
  };

  const createTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!organizationId || !activeCompany || !supabaseRef.current || !taskTitle.trim()) return;
    setCreatingTask(true);
    const result = await runQuery(supabaseRef.current.from("tasks").insert({
      organization_id: organizationId,
      competitor_id: activeCompany.id,
      competitor_name: activeCompany.name,
      section_type: taskBlock,
      title: taskTitle.trim(),
      description: taskDescription.trim() || null,
      priority: taskPriority,
      status: "open",
      due_date: taskDueDate || null,
    }).select("id"));
    setCreatingTask(false);
    if (result.error) {
      showToast("error", "Could not create action: " + result.error);
      return;
    }
    setTaskOpen(false);
    showToast("success", "Action added to the workspace task list.");
  };

  const coverage = useMemo(() => {
    if (!bundle) return [];
    const financialCount = ["financialFacts", "financialSegments", "financialGuidance", "financialCommentary"]
      .reduce((sum, key) => sum + getCount(bundle, key as keyof EvidenceBundle), 0);
    return [
      { label: "News & developments", value: getCount(bundle, "developments") + getCount(bundle, "newsEvents"), icon: FileText },
      { label: "Active hiring", value: getCount(bundle, "jobs"), icon: Users },
      { label: "Tech assets", value: getCount(bundle, "assets"), icon: Cpu },
      { label: "Facilities & equipment", value: getCount(bundle, "facilities") + getCount(bundle, "equipment"), icon: MapPin },
      { label: "Financial records", value: financialCount, icon: CircleDollarSign },
    ];
  }, [bundle]);

  if (loadingCompanies) {
    return <div className="flex h-full min-h-[420px] items-center justify-center bg-[#F6F7F9]"><Loader2 className="h-5 w-5 animate-spin text-violet-600" /><span className="ml-2 text-sm text-slate-500">Connecting to RivalMap intelligence…</span></div>;
  }

  if (error && !companies.length) {
    return (
      <main className="flex h-full min-h-[420px] items-center justify-center bg-[#F6F7F9] p-6">
        <div className="max-w-xl rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-amber-700"><AlertCircle size={18} /><h1 className="font-bold">Canvas data unavailable</h1></div>
          <p className="mt-2 text-sm leading-6 text-slate-600">{error}</p>
          <p className="mt-3 text-xs leading-5 text-slate-400">This page no longer falls back to hard-coded demo figures. Check the active workspace and Supabase connection, then reload.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex h-full min-h-0 flex-col overflow-hidden bg-[#F6F7F9] text-slate-900">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white"><Layers size={18} /></div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[15px] font-extrabold tracking-tight text-slate-950">Business Model Canvas</h1>
              <span className="rounded-full border border-violet-100 bg-violet-50 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.12em] text-violet-700">9-block model</span>
            </div>
            <p className="mt-0.5 text-[10px] text-slate-400">Source-linked intelligence · editable workspace model</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative flex min-w-[185px] items-center">
            <span className="sr-only">Select competitor</span>
            <select
              value={activeCompanyId}
              onChange={(event) => setActiveCompanyId(event.target.value)}
              className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-8 text-[11px] font-bold text-slate-700 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
            >
              {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 text-slate-400" />
          </label>
          <span className={cn("inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[10px] font-bold", dirty ? "border-amber-200 bg-amber-50 text-amber-800" : "border-emerald-100 bg-emerald-50 text-emerald-700")}>
            {dirty ? <Clock3 size={12} /> : <CheckCircle2 size={12} />}
            {dirty ? "Unsaved edits" : "Saved"}
          </span>
          <button type="button" onClick={() => openTask()} disabled={!activeCompany} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><ClipboardList size={13} /> Create action</button>
          <button type="button" onClick={() => void shareCanvas()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50"><Share2 size={13} /> Copy link</button>
          <button type="button" onClick={exportCanvas} disabled={!blockItems} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"><Download size={13} /> Export</button>
          <button type="button" onClick={() => void saveCanvas()} disabled={!dirty || saving || loadingEvidence || !blockItems} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-[10px] font-extrabold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40">
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {saving ? "Saving…" : "Save canvas"}
          </button>
        </div>
      </header>

      <div className="flex shrink-0 flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] font-extrabold tracking-tight text-slate-950">{activeCompany?.name ?? "Select a competitor"}</h2>
              {activeCompany?.is_primary && <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.12em] text-white">Primary competitor</span>}
              {activeCompany?.domain && <a href={profileUrl(activeCompany) ?? undefined} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 hover:text-blue-800">{activeCompany.domain} <ArrowUpRight size={11} /></a>}
            </div>
            <p className="mt-1 max-w-3xl text-[11px] leading-5 text-slate-500">{activeCompany?.description || "No company description is recorded in the competitor profile."}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-[10px] font-semibold text-slate-400">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Supabase-backed</span>
            <span className="hidden h-4 w-px bg-slate-200 sm:block" />
            <span className="hidden sm:inline">{bundle ? Object.values(bundle).reduce((sum, result) => sum + result.count, 0).toLocaleString() + " source records checked" : "Loading source records…"}</span>
          </div>
        </div>

        {coverage.length > 0 && (
          <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
            {coverage.map((entry) => {
              const Icon = entry.icon;
              return (
                <div key={entry.label} className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-slate-500 shadow-sm"><Icon size={14} /></span>
                  <div className="min-w-0">
                    <div className="text-[14px] font-extrabold tabular-nums text-slate-900">{entry.value.toLocaleString()}</div>
                    <div className="truncate text-[9px] font-semibold text-slate-400">{entry.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <section className="min-h-0 flex-1 overflow-auto p-3 sm:p-4 lg:p-5">
        <div className="mx-auto max-w-[1800px]">
          {loadingEvidence && (
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-[11px] font-semibold text-blue-800"><Loader2 size={14} className="animate-spin" /> Rebuilding the canvas from current competitor, financial, hiring, technology, industrial and news records…</div>
          )}
          {sourceWarnings.length > 0 && !loadingEvidence && (
            <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-5 text-amber-800">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>Some source tables could not be read: {sourceWarnings.join(", ")}. The canvas is showing the records that were accessible; missing data has not been filled with assumptions.</span>
            </div>
          )}

          {blockItems && (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-slate-500">Business Model Canvas</div>
                  <p className="mt-1 text-[10px] text-slate-400">Read the business across all nine blocks. Use <Pencil size={10} className="inline" /> to edit a signal, <Plus size={10} className="inline" /> to add a note, or create a task for follow-up.</p>
                </div>
                <div className="flex items-center gap-2 text-[9px] font-semibold text-slate-400">
                  <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-500" /> Source-backed record</span>
                  <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> Analyst note</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5 xl:grid-rows-[minmax(260px,1fr)_minmax(260px,1fr)_minmax(235px,0.9fr)]">
                <div className="xl:col-start-1 xl:row-start-1 xl:row-span-2">
                  <CanvasBlock block={BLOCKS[0]} items={visibleItems("key_partners")} totalCount={visibleItems("key_partners").length} expanded={!!expandedBlocks.key_partners} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
                <div className="xl:col-start-2 xl:row-start-1">
                  <CanvasBlock block={BLOCKS[1]} items={visibleItems("key_activities")} totalCount={visibleItems("key_activities").length} expanded={!!expandedBlocks.key_activities} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
                <div className="xl:col-start-2 xl:row-start-2">
                  <CanvasBlock block={BLOCKS[2]} items={visibleItems("key_resources")} totalCount={visibleItems("key_resources").length} expanded={!!expandedBlocks.key_resources} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
                <div className="xl:col-start-3 xl:row-start-1 xl:row-span-2">
                  <CanvasBlock block={BLOCKS[3]} items={visibleItems("value_propositions")} totalCount={visibleItems("value_propositions").length} expanded={!!expandedBlocks.value_propositions} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
                <div className="xl:col-start-4 xl:row-start-1">
                  <CanvasBlock block={BLOCKS[4]} items={visibleItems("customer_relationships")} totalCount={visibleItems("customer_relationships").length} expanded={!!expandedBlocks.customer_relationships} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
                <div className="xl:col-start-4 xl:row-start-2">
                  <CanvasBlock block={BLOCKS[5]} items={visibleItems("channels")} totalCount={visibleItems("channels").length} expanded={!!expandedBlocks.channels} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
                <div className="xl:col-start-5 xl:row-start-1 xl:row-span-2">
                  <CanvasBlock block={BLOCKS[6]} items={visibleItems("customer_segments")} totalCount={visibleItems("customer_segments").length} expanded={!!expandedBlocks.customer_segments} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
                <div className="xl:col-start-1 xl:col-span-2 xl:row-start-3">
                  <CanvasBlock block={BLOCKS[7]} items={visibleItems("cost_structure")} totalCount={visibleItems("cost_structure").length} expanded={!!expandedBlocks.cost_structure} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
                <div className="xl:col-start-3 xl:col-span-3 xl:row-start-3">
                  <CanvasBlock block={BLOCKS[8]} items={visibleItems("revenue_streams")} totalCount={visibleItems("revenue_streams").length} expanded={!!expandedBlocks.revenue_streams} editingId={editingId} draftText={draftText} onDraftChange={setDraftText} onStartEdit={startEdit} onSaveEdit={saveEdit} onCancelEdit={cancelEdit} onAddNote={addNote} onRemoveItem={removeItem} onToggleExpanded={(id) => setExpandedBlocks((previous) => ({ ...previous, [id]: !previous[id] }))} isNewNote={!!editingNewId} />
                </div>
              </div>

              <footer className="mt-4 flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[10px] leading-5 text-slate-500 sm:flex-row sm:items-start sm:justify-between">
                <p><ShieldCheck size={12} className="mr-1 inline text-emerald-600" /> Data-backed entries link to their source where available. Analyst edits are stored separately from the source records and scoped to this workspace.</p>
                <p className="shrink-0 font-semibold text-slate-400">Blank means “not verified”, not zero.</p>
              </footer>
            </>
          )}
          {!blockItems && !loadingEvidence && activeCompany && (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Select a company to load its canvas evidence.</div>
          )}
        </div>
      </section>

      {toast && (
        <div className={cn("fixed bottom-5 right-5 z-[120] flex max-w-[min(90vw,460px)] items-start gap-2 rounded-xl border px-4 py-3 text-[11px] font-semibold shadow-lg", toast.kind === "error" ? "border-red-200 bg-white text-red-700" : toast.kind === "success" ? "border-emerald-200 bg-white text-emerald-700" : "border-slate-200 bg-white text-slate-700")}>
          {toast.kind === "error" ? <AlertCircle size={15} className="mt-0.5 shrink-0" /> : toast.kind === "success" ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : <Share2 size={15} className="mt-0.5 shrink-0" />}
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} className="ml-2 text-slate-400 hover:text-slate-700"><X size={13} /></button>
        </div>
      )}

      {taskOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="canvas-task-title">
          <form onSubmit={createTask} className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <div className="flex items-center gap-2 text-violet-700"><ClipboardList size={16} /><span className="text-[9px] font-extrabold uppercase tracking-[0.15em]">Workspace action</span></div>
                <h2 id="canvas-task-title" className="mt-1 text-[16px] font-extrabold text-slate-950">Create a follow-up task</h2>
                <p className="mt-1 text-[11px] text-slate-500">This creates a real task linked to the selected competitor and canvas block.</p>
              </div>
              <button type="button" onClick={() => setTaskOpen(false)} aria-label="Close action dialog" className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800"><X size={16} /></button>
            </div>
            <div className="space-y-4 px-5 py-4">
              <label className="block">
                <span className="mb-1.5 block text-[10px] font-extrabold text-slate-600">Canvas block</span>
                <select value={taskBlock} onChange={(event) => setTaskBlock(event.target.value as BlockId)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-800 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10">
                  {BLOCKS.map((block) => <option key={block.id} value={block.id}>{block.title}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[10px] font-extrabold text-slate-600">Task title</span>
                <input required maxLength={180} value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[10px] font-extrabold text-slate-600">Description</span>
                <textarea rows={3} value={taskDescription} onChange={(event) => setTaskDescription(event.target.value)} className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-[11px] leading-5 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10" />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-extrabold text-slate-600">Priority</span>
                  <select value={taskPriority} onChange={(event) => setTaskPriority(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[11px] outline-none focus:border-violet-400">
                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-extrabold text-slate-600">Due date (optional)</span>
                  <input type="date" value={taskDueDate} onChange={(event) => setTaskDueDate(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[11px] outline-none focus:border-violet-400" />
                </label>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
              <button type="button" onClick={() => setTaskOpen(false)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={creatingTask || !taskTitle.trim()} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-4 py-2 text-[10px] font-extrabold text-white hover:bg-slate-800 disabled:opacity-40">{creatingTask ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} {creatingTask ? "Creating…" : "Create task"}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
