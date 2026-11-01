/**
 * Supabase Data Access Layer — Developments / News
 *
 * SCHEMA FACTS:
 *  - `developments` has NO organization_id. Uses company_id (text) = competitors.external_id
 *  - `news_events` has NO organization_id. Uses company_id (text) = competitors.external_id
 *  - `news_articles` has NO organization_id, no competitor link at top-level
 *
 * Resolution strategy:
 *  1. Query competitors by org to get external_ids
 *  2. Query developments by company_id IN (external_ids)
 *  3. If no developments, fall back to news_items (org-scoped)
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, DevelopmentRow, NewsEventRow, NewsArticleRow, CompetitorRow } from "@/lib/supabase/types";
import type { IntelligenceSignal } from "@/lib/types";
import { formatPublishedDate, isVerifiedPublicationDateSource } from "@/lib/dateFormat";

type SB = SupabaseClient<Database>;

// ── Mappers ────────────────────────────────────────────────────────────────────

export function developmentToSignal(
  dev: DevelopmentRow,
  competitorSlug: string = ""
): IntelligenceSignal {
  const details = dev.details && typeof dev.details === "object" && !Array.isArray(dev.details)
    ? dev.details as Record<string, unknown>
    : {};
  const hasVerifiedPublicationDate = isVerifiedPublicationDateSource(details.date_source);

  return {
    id: dev.id,
    company: {
      name: dev.company_name,
      slug: competitorSlug,
    },
    pillar: dev.category,
    type: dev.event_type,
    category: dev.category,
    title: dev.title,
    summary: dev.summary,
    whyItMatters: dev.why_it_matters ?? undefined,
    date: hasVerifiedPublicationDate ? formatPublishedDate(dev.published_at) : "Date unavailable",
    geography: dev.geography ?? undefined,
    businessLine: dev.business_line ?? undefined,
    source: {
      name: dev.source_title,
      url: dev.source_url,
      ...(hasVerifiedPublicationDate ? { publishedAt: dev.published_at } : {}),
    },
  };
}

export function newsEventToSignal(
  event: NewsEventRow,
  article: NewsArticleRow | null,
  competitorSlug: string = ""
): IntelligenceSignal {
  const hasVerifiedPublicationDate = Boolean(
    article && isVerifiedPublicationDateSource(article.date_source)
  );

  return {
    id: event.id,
    company: {
      name: event.company_name,
      slug: competitorSlug,
    },
    pillar: event.category,
    type: event.event_type,
    category: event.category,
    title: event.title,
    summary: event.summary,
    date: hasVerifiedPublicationDate && article
      ? formatPublishedDate(article.published_at)
      : "Date unavailable",
    geography: event.geography ?? undefined,
    businessLine: event.business_line ?? undefined,
    source: article
      ? {
          name: article.source_name,
          url: article.article_url,
          ...(hasVerifiedPublicationDate ? { publishedAt: article.published_at } : {}),
        }
      : undefined,
  };
}

// ── Core queries ───────────────────────────────────────────────────────────────

/**
 * Fetch developments by company_id(s).
 * developments has NO organization_id — filter by company_id.
 */
export async function getDevelopmentsByCompanyIds(
  supabase: SB,
  companyIds: string[],
  options: { limit?: number } = {}
): Promise<{ data: DevelopmentRow[]; error: string | null }> {
  if (companyIds.length === 0) return { data: [], error: null };

  const { data, error } = await supabase
    .from("developments")
    .select("*")
    .in("company_id", companyIds)
    .order("published_at", { ascending: false })
    .limit(options.limit ?? 200);

  return { data: (data as DevelopmentRow[] | null) ?? [], error: error?.message ?? null };
}

/**
 * Fetch a single competitor's developments by company_id.
 */
export async function getDevelopmentsByCompanyId(
  supabase: SB,
  companyId: string,
  options: { limit?: number } = {}
): Promise<{ data: DevelopmentRow[]; error: string | null }> {
  const { data, error } = await supabase
    .from("developments")
    .select("*")
    .eq("company_id", companyId)
    .order("published_at", { ascending: false })
    .limit(options.limit ?? 100);

  return { data: (data as DevelopmentRow[] | null) ?? [], error: error?.message ?? null };
}

/**
 * Fetch developments for all competitors in an org.
 * Resolves external_ids from the competitors table first.
 */
export async function getDevelopmentsForOrg(
  supabase: SB,
  organizationId: string,
  options: { limit?: number } = {}
): Promise<{ data: IntelligenceSignal[]; error: string | null }> {
  // Step 1: get all competitor external_ids + slugs for this org
  const { data: rawComps, error: compErr } = await supabase
    .from("competitors")
    .select("id, slug, external_id, name")
    .eq("organization_id", organizationId)
    .eq("is_tracked", true);

  if (compErr) return { data: [], error: compErr.message };

  const comps = (rawComps as Array<Pick<CompetitorRow, "id" | "slug" | "external_id" | "name">> | null) ?? [];
  const tracked = comps.filter(c => c.external_id);
  if (tracked.length === 0) return { data: [], error: null };

  const companyIds = tracked.map(c => c.external_id!);
  const slugByCompanyId = new Map(tracked.map(c => [c.external_id!, c.slug]));

  // Step 2: fetch developments by company_id
  const { data: devs, error: devErr } = await getDevelopmentsByCompanyIds(supabase, companyIds, options);
  if (devErr) return { data: [], error: devErr };

  const signals = devs.map(d =>
    developmentToSignal(d, slugByCompanyId.get(d.company_id) ?? "")
  );

  return { data: signals, error: null };
}

/**
 * Fetch developments as IntelligenceSignals.
 * @param competitorId - UUID of the competitor in our DB (optional — if omitted, fetches all for org)
 */
export async function getDevelopmentsAsSignals(
  supabase: SB,
  organizationId: string,
  options: { competitorId?: string; limit?: number } = {}
): Promise<{ data: IntelligenceSignal[]; error: string | null }> {
  if (options.competitorId) {
    // Resolve external_id for this competitor
    const { data: rawComp } = await supabase
      .from("competitors")
      .select("external_id, slug")
      .eq("organization_id", organizationId)
      .eq("id", options.competitorId)
      .maybeSingle();

    const comp = rawComp as Pick<CompetitorRow, "external_id" | "slug"> | null;

    if (!comp?.external_id) {
      // No external_id — fall back to news_items
      return getNewsItemsAsSignals(supabase, organizationId, options.competitorId, options.limit);
    }

    const { data: devs, error } = await getDevelopmentsByCompanyId(
      supabase,
      comp.external_id,
      { limit: options.limit }
    );
    if (error) return { data: [], error };

    return {
      data: devs.map(d => developmentToSignal(d, comp.slug)),
      error: null,
    };
  }

  // All competitors for the org
  return getDevelopmentsForOrg(supabase, organizationId, options);
}

/**
 * Fetch news_items (org-scoped) for a single competitor as signals.
 */
export async function getNewsItemsAsSignals(
  supabase: SB,
  organizationId: string,
  competitorId?: string,
  limit = 100
): Promise<{ data: IntelligenceSignal[]; error: string | null }> {
  type NewsItemWithComp = {
    id: string;
    title: string;
    summary: string | null;
    url: string | null;
    published_at: string | null;
    category: string | null;
    competitors: { name: string; slug: string } | null;
  };

  let query = supabase
    .from("news_items")
    .select("id, title, summary, url, published_at, category, competitors!news_items_competitor_id_fkey(name, slug)")
    .eq("organization_id", organizationId)
    .order("published_at", { ascending: false })
    .limit(limit);

  if (competitorId) {
    query = query.eq("competitor_id", competitorId);
  }

  const { data, error } = await query;
  if (error) return { data: [], error: error.message };

  const signals: IntelligenceSignal[] = ((data as NewsItemWithComp[] | null) ?? []).map(item => ({
    id: item.id,
    company: {
      name: item.competitors?.name ?? "Unknown",
      slug: item.competitors?.slug ?? "",
    },
    pillar: item.category ?? "News",
    type: item.category ?? "News",
    category: item.category ?? undefined,
    title: item.title,
    summary: item.summary ?? "",
    date: item.published_at
      ? new Date(item.published_at).toLocaleDateString("en-GB", {
          day: "2-digit", month: "short", year: "numeric",
        })
      : "",
    source: item.url ? { name: "Source", url: item.url } : undefined,
  }));

  return { data: signals, error: null };
}

// Keep for backwards compat
export const getNewsItems = getNewsItemsAsSignals;
