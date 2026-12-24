"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import type { ScrapingUrls, UpdateCompetitorInput } from "@/lib/competitors/types";
import { getCompetitorIntelligence } from "@/lib/intelligence/getCompetitorIntelligence";

const DEBUG = process.env.NODE_ENV === "development";
function dbg(label: string, ...args: unknown[]) {
  if (DEBUG) console.log(`[competitors/actions] ${label}`, ...args);
}

type SourceRecord = {
  organization_id: string;
  competitor_id: string;
  pillar_id: string | null;
  source_name: string;
  source_url: string;
  normalized_url: string;
  source_type: "web" | "press_release" | "annual_report" | "regulatory" | "news" | "social" | "jobs" | "filing" | "api" | "manual" | "other";
  trust_level: "unrated" | "low" | "medium" | "high" | "primary";
  monitoring_enabled: boolean;
  refresh_interval_minutes: number;
  configuration: Record<string, unknown>;
  created_by: string;
};

export type AddCompetitorResult = {
  competitor: Record<string, unknown>;
  sourcesAdded: number;
  sourceWarning: string | null;
};

export type UpdateSourcesResult =
  | { ok: true; sourcesAdded: number }
  | { ok: false; reason: "not_in_supabase" | "db_error"; message: string };

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim())
    : [];
}

function normalizeDomain(value: string): string {
  const input = value.trim().replace(/^https?:\/\//i, "").split(/[/?#]/)[0].replace(/^www\./i, "");
  return input.toLowerCase();
}

function slugify(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}

function normalizeSourceUrl(value: string): string {
  try {
    const url = new URL(value);
    url.hash = "";
    return url.toString().replace(/\/+$/, "").toLowerCase();
  } catch {
    return value.trim().replace(/\/+$/, "").toLowerCase();
  }
}

function sourcePillar(group: string): string | null {
  if (group === "governance") return "aecaa1fb-c904-4fe1-bedb-00b9c8553771";
  if (group === "financial") return "99e47f7a-f04d-4fe7-97c1-a97fdc9f3c35";
  if (group === "linkedin") return "0c62ff01-e7ae-4518-beb5-f47fc179f304";
  if (group === "news") return "9afcecef-a1ff-4dd3-938f-e1feab39248a";
  return "b4073530-625c-4a1f-addd-efd54b0606cd";
}

function sourceRecordsForCompetitor(args: {
  organizationId: string;
  competitorId: string;
  userId: string;
  domain: string;
  website: string | null;
  scrapingUrls: ScrapingUrls | Record<string, unknown>;
}): SourceRecord[] {
  const rows: SourceRecord[] = [];
  const seen = new Set<string>();
  const config = args.scrapingUrls as Record<string, unknown>;
  const governance = (config.governance && typeof config.governance === "object" ? config.governance : {}) as Record<string, unknown>;
  const news = (config.news && typeof config.news === "object" ? config.news : {}) as Record<string, unknown>;
  const linkedin = (config.linkedin && typeof config.linkedin === "object" ? config.linkedin : {}) as Record<string, unknown>;
  const financial = (config.financial && typeof config.financial === "object" ? config.financial : {}) as Record<string, unknown>;

  const add = (
    name: string,
    urlValue: string,
    group: string,
    sourceType: SourceRecord["source_type"],
    isOfficialDomain = false,
  ) => {
    const url = urlValue.trim();
    if (!/^https?:\/\//i.test(url)) return;
    const normalized = normalizeSourceUrl(url);
    if (seen.has(normalized)) return;
    seen.add(normalized);
    rows.push({
      organization_id: args.organizationId,
      competitor_id: args.competitorId,
      pillar_id: sourcePillar(group),
      source_name: name,
      source_url: url,
      normalized_url: normalized,
      source_type: sourceType,
      trust_level: isOfficialDomain ? "primary" : "unrated",
      monitoring_enabled: true,
      refresh_interval_minutes: 1440,
      configuration: {
        origin: "competitor_add_ui",
        source_group: group,
        verification_status: isOfficialDomain ? "official_company_domain" : "user_supplied_unverified",
      },
      created_by: args.userId,
    });
  };

  const website = args.website || `https://${args.domain}`;
  add("Official website", website, "company", "web", true);

  for (const url of toStringArray(governance.boardUrls ?? governance.board_urls)) add("Board / governance", url, "governance", "web");
  for (const url of toStringArray(governance.executiveUrls ?? governance.executive_urls)) add("Executive / leadership", url, "governance", "web");
  for (const url of toStringArray(governance.shareholderUrls ?? governance.shareholder_urls)) add("Shareholder information", url, "governance", "filing");
  for (const url of toStringArray(news.newsUrls ?? news.news_urls)) add("News / media", url, "news", "news");
  for (const url of toStringArray(news.acquisitionUrls ?? news.acquisition_urls)) add("Acquisition announcements", url, "news", "press_release");
  for (const url of toStringArray(news.announcementUrls ?? news.announcement_urls)) add("Company announcements", url, "news", "press_release");
  for (const url of [toText(linkedin.companyUrl ?? linkedin.company_url), toText(linkedin.postsUrl ?? linkedin.posts_url)].filter(Boolean)) {
    add("LinkedIn company profile", url, "linkedin", "social");
  }
  for (const url of [toText(linkedin.jobsUrl ?? linkedin.jobs_url)].filter(Boolean)) add("LinkedIn jobs", url, "linkedin", "jobs");
  for (const url of toStringArray(financial.irUrls ?? financial.ir_urls)) add("Investor relations", url, "financial", "web");
  for (const url of toStringArray(financial.annualReportUrls ?? financial.annual_report_urls)) add("Annual report", url, "financial", "annual_report");
  for (const url of toStringArray(financial.quarterlyUrls ?? financial.quarterly_urls)) add("Quarterly results", url, "financial", "filing");
  for (const url of toStringArray(financial.filingUrls ?? financial.filing_urls)) add("Regulatory filings", url, "financial", "filing");

  return rows;
}

async function getWorkspaceClient() {
  const tenant = await resolveTenant();
  if (!tenant) throw new Error("Your active workspace could not be resolved. Sign in and select a workspace first.");
  const client = await createServerSupabaseClient();
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError || !user) throw new Error("Your sign-in session has expired. Please sign in again.");
  return {
    tenant,
    user,
    database: client as unknown as SupabaseClient,
  };
}

async function resolveCompetitorUuid(
  database: SupabaseClient,
  organizationId: string,
  idOrSlug: string,
): Promise<string | null> {
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidPattern.test(idOrSlug)) return idOrSlug;
  const { data, error } = await database
    .from("competitors")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("slug", idOrSlug)
    .maybeSingle();
  if (error) {
    console.error("[competitors/actions] Competitor slug lookup failed:", error.message);
    return null;
  }
  return typeof data?.id === "string" ? data.id : null;
}

/**
 * Add a competitor to the signed-in user's active workspace.
 * This is intentionally cookie-backed and RLS-protected: there is no
 * service-role fallback and no "first organization" lookup.
 */
export async function addCompetitorToSupabase(input: Record<string, unknown>): Promise<AddCompetitorResult> {
  const { tenant, user, database } = await getWorkspaceClient();
  const name = toText(input.name);
  const domain = normalizeDomain(toText(input.domain));
  if (!name) throw new Error("Company name is required.");
  if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) throw new Error("Enter a valid company domain.");

  const slug = slugify(toText(input.slug) || name);
  if (!slug) throw new Error("Could not create a valid company slug.");

  const scrapingUrls = (input.scraping_urls ?? input.scrapingUrls ?? {}) as ScrapingUrls;
  const coreServices = toStringArray(input.core_services ?? input.core_business ?? input.coreBusiness);
  const keyMarkets = toStringArray(input.key_markets ?? input.keyMarkets);
  const websiteValue = toText(input.website);
  const website = websiteValue
    ? (/^https?:\/\//i.test(websiteValue) ? websiteValue : `https://${websiteValue}`)
    : `https://${domain}`;

  const payload = {
    organization_id: tenant.id,
    name,
    slug,
    domain,
    website,
    description: toText(input.description) || null,
    provider_type: input.provider_type === "partner" || input.provider_type === "client" || input.provider_type === "supplier" || input.provider_type === "market_reference"
      ? input.provider_type
      : "competitor",
    status: input.status === "paused" ? "paused" : "recently_added",
    is_primary: false,
    is_tracked: true,
    core_services: coreServices,
    key_markets: keyMarkets,
    scraping_urls: scrapingUrls,
    metadata: input.metadata && typeof input.metadata === "object" ? input.metadata : {},
    added_by: user.id,
  };

  const { data, error } = await database
    .from("competitors")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    console.error("[competitors/actions] Could not create competitor:", error?.message ?? "No row returned");
    throw new Error(error?.message ?? "Could not save the competitor.");
  }

  const sourceRows = sourceRecordsForCompetitor({
    organizationId: tenant.id,
    competitorId: String(data.id),
    userId: user.id,
    domain,
    website,
    scrapingUrls,
  });

  let sourcesAdded = 0;
  let sourceWarning: string | null = null;
  if (sourceRows.length) {
    const { data: existingSources, error: existingError } = await database
      .from("intelligence_sources")
      .select("normalized_url")
      .eq("organization_id", tenant.id)
      .eq("competitor_id", data.id);
    if (existingError) {
      sourceWarning = existingError.message;
    } else {
      const existingUrls = new Set((existingSources ?? []).map((row) => String(row.normalized_url ?? "")));
      const newRows = sourceRows.filter((row) => !existingUrls.has(row.normalized_url));
      if (newRows.length) {
        const { error: sourceError } = await database.from("intelligence_sources").insert(newRows);
        if (sourceError) sourceWarning = sourceError.message;
        else sourcesAdded = newRows.length;
      }
    }
  }

  dbg("Created competitor in active workspace", { slug, id: data.id, sourcesAdded });
  return {
    competitor: data as unknown as Record<string, unknown>,
    sourcesAdded,
    sourceWarning,
  };
}

/** Read saved source configuration for a competitor in the active workspace. */
export async function fetchCompetitorSources(competitorId: string): Promise<ScrapingUrls | null> {
  const { tenant, database } = await getWorkspaceClient();
  const uuid = await resolveCompetitorUuid(database, tenant.id, competitorId);
  if (!uuid) return null;

  const { data, error } = await database
    .from("competitors")
    .select("scraping_urls")
    .eq("organization_id", tenant.id)
    .eq("id", uuid)
    .maybeSingle();
  if (error) {
    console.error("[competitors/actions] Could not read competitor sources:", error.message);
    return null;
  }
  return (data?.scraping_urls ?? null) as ScrapingUrls | null;
}

/** Persist source settings and keep the normalized source catalog in sync. */
export async function updateCompetitorSources(
  competitorId: string,
  scrapingUrls: ScrapingUrls,
): Promise<UpdateSourcesResult> {
  try {
    const { tenant, user, database } = await getWorkspaceClient();
    const uuid = await resolveCompetitorUuid(database, tenant.id, competitorId);
    if (!uuid) {
      return { ok: false, reason: "not_in_supabase", message: `Competitor "${competitorId}" was not found in this workspace.` };
    }

    const { data: existing, error: readError } = await database
      .from("competitors")
      .select("domain,website,scraping_urls")
      .eq("organization_id", tenant.id)
      .eq("id", uuid)
      .single();
    if (readError || !existing) {
      return { ok: false, reason: "db_error", message: readError?.message ?? "Could not load competitor source settings." };
    }

    const current = (existing.scraping_urls ?? {}) as Record<string, unknown>;
    const merged = { ...current, ...scrapingUrls };
    const { error: updateError } = await database
      .from("competitors")
      .update({ scraping_urls: merged })
      .eq("organization_id", tenant.id)
      .eq("id", uuid);
    if (updateError) return { ok: false, reason: "db_error", message: updateError.message };

    const sourceRows = sourceRecordsForCompetitor({
      organizationId: tenant.id,
      competitorId: uuid,
      userId: user.id,
      domain: toText(existing.domain),
      website: toText(existing.website) || null,
      scrapingUrls: merged as ScrapingUrls,
    });
    const { data: existingSources, error: sourceReadError } = await database
      .from("intelligence_sources")
      .select("normalized_url")
      .eq("organization_id", tenant.id)
      .eq("competitor_id", uuid);
    if (sourceReadError) return { ok: false, reason: "db_error", message: "Settings saved, but the source registry could not be read: " + sourceReadError.message };

    const existingUrls = new Set((existingSources ?? []).map((row) => String(row.normalized_url ?? "")));
    const newRows = sourceRows.filter((row) => !existingUrls.has(row.normalized_url));
    if (newRows.length) {
      const { error: insertError } = await database.from("intelligence_sources").insert(newRows);
      if (insertError) return { ok: false, reason: "db_error", message: "Settings saved, but research sources could not be registered: " + insertError.message };
    }
    return { ok: true, sourcesAdded: newRows.length };
  } catch (error) {
    return { ok: false, reason: "db_error", message: error instanceof Error ? error.message : "Unexpected error while updating research sources." };
  }
}

export async function updateCompetitorInSupabase(id: string, patch: UpdateCompetitorInput) {
  const { tenant, database } = await getWorkspaceClient();
  const uuid = await resolveCompetitorUuid(database, tenant.id, id);
  if (!uuid) throw new Error("Competitor was not found in the active workspace.");

  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.domain !== undefined) payload.domain = normalizeDomain(patch.domain);
  if (patch.website !== undefined) payload.website = patch.website;
  if (patch.description !== undefined) payload.description = patch.description;
  if (patch.coreBusiness !== undefined) payload.core_services = patch.coreBusiness;
  if (patch.keyMarkets !== undefined) payload.key_markets = patch.keyMarkets;
  if (patch.scrapingUrls !== undefined) payload.scraping_urls = patch.scrapingUrls;

  const { data, error } = await database
    .from("competitors")
    .update(payload)
    .eq("organization_id", tenant.id)
    .eq("id", uuid)
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Could not update competitor.");
  return data as unknown as Record<string, unknown>;
}

export async function archiveCompetitorInSupabase(id: string) {
  const { tenant, database } = await getWorkspaceClient();
  const uuid = await resolveCompetitorUuid(database, tenant.id, id);
  if (!uuid) throw new Error("Competitor was not found in the active workspace.");
  const { error } = await database
    .from("competitors")
    .update({ status: "archived", is_tracked: false })
    .eq("organization_id", tenant.id)
    .eq("id", uuid);
  if (error) throw new Error(error.message);
  return { ok: true };
}

/** Return only competitors belonging to the signed-in user's active workspace. */
export async function fetchAllCompetitors(organizationId: string | null) {
  const {tenant} = await getTenantContext();
  if (!tenant) return [];
  if (organizationId && organizationId !== tenant.id) return [];

  const client = await createServerSupabaseClient();
  const database = client as unknown as SupabaseClient;
  const { data, error } = await database
    .from("competitors")
    .select("*")
    .eq("organization_id", tenant.id)
    .neq("status", "archived")
    .order("is_primary", { ascending: false })
    .order("name");

  if (error) {
    console.error("[competitors/actions] Could not load workspace competitors:", error.message);
    throw new Error(error.message);
  }
  dbg("fetchAllCompetitors → count", data?.length);
  return data ?? [];
}

export async function refreshCompetitorIntelligence(competitorId: string) {
  dbg("refreshCompetitorIntelligence → competitorId", competitorId);
  return await getCompetitorIntelligence(competitorId);
}
