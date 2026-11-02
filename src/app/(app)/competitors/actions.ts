"use server";

import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import { CompetitorRow } from "@/lib/supabase/types";
import { ScrapingUrls } from "@/lib/competitors/types";

// ── Debug logger (server-side) ──────────────────────────────────────────────
const DEBUG = process.env.NODE_ENV === "development";
function dbg(label: string, ...args: unknown[]) {
  if (DEBUG) console.log(`[competitors/actions] ${label}`, ...args);
}

// ── UUID v4 pattern ───────────────────────────────────────────────────────────
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resolve a competitor identifier to a real Supabase UUID.
 * Local seed competitors use slugs (e.g. "dnv") as their in-memory id.
 * If the passed value is already a UUID we use it directly;
 * otherwise we query competitors.slug to find the real id.
 * Returns null if no matching row is found.
 */
async function resolveCompetitorUuid(
  supabase: any,
  idOrSlug: string,
): Promise<string | null> {
  if (UUID_RE.test(idOrSlug)) {
    dbg("resolveCompetitorUuid → already a UUID", idOrSlug);
    return idOrSlug;
  }

  dbg("resolveCompetitorUuid → slug lookup", idOrSlug);
  const { data, error } = await supabase
    .from("competitors")
    .select("id")
    .eq("slug", idOrSlug)
    .maybeSingle();

  if (error) {
    console.error("resolveCompetitorUuid slug lookup error:", error);
    return null;
  }

  const resolved = data?.id ?? null;
  dbg("resolveCompetitorUuid → resolved", idOrSlug, "→", resolved);
  return resolved;
}

export async function addCompetitorToSupabase(input: Partial<CompetitorRow>) {
  dbg("addCompetitorToSupabase → input", input);
  const supabase = await createServiceRoleClient();
  
  // Organization ID is required, we can grab the first one or use a default one 
  // since this is a demonstration environment. Let's fetch an org ID if not provided.
  let orgId = input.organization_id;
  if (!orgId) {
    const { data: orgs } = await (supabase as any).from('organizations').select('id').limit(1);
    dbg("orgs lookup", orgs);
    if (orgs && orgs.length > 0) {
      orgId = orgs[0].id;
    }
  }

  // Fallback to logo_dev URL if domain is present and token exists
  let logoUrl = (input as any).logo_url;
  if (!logoUrl && input.domain && process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN) {
    logoUrl = `https://img.logo.dev/${input.domain}?token=${process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN}&size=128&format=png&fallback=monogram`;
  }

  const payload = {
    ...input,
    organization_id: orgId,
    logo_url: logoUrl,
  };

  dbg("addCompetitorToSupabase → payload", payload);

  const { data, error } = await (supabase as any)
    .from("competitors")
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error("Error inserting competitor into Supabase:", error);
    throw new Error(error.message);
  }

  dbg("addCompetitorToSupabase → success", data?.id);
  return data;
}

/**
 * Fetch the current scraping_urls JSON for a competitor.
 * Used to pre-populate the Edit dialog on open.
 */
export async function fetchCompetitorSources(competitorId: string): Promise<ScrapingUrls | null> {
  dbg("fetchCompetitorSources → competitorId", competitorId);
  const supabase = await createServiceRoleClient();

  const uuid = await resolveCompetitorUuid(supabase, competitorId);
  if (!uuid) {
    // Competitor only exists in local mock data — not yet in Supabase
    dbg("fetchCompetitorSources → not found in Supabase (mock-only competitor)", competitorId);
    return null;
  }

  const { data, error } = await (supabase as any)
    .from("competitors")
    .select("scraping_urls")
    .eq("id", uuid)
    .single();

  if (error) {
    console.error("fetchCompetitorSources error:", error);
    return null;
  }

  dbg("fetchCompetitorSources → raw scraping_urls", data?.scraping_urls);
  return (data?.scraping_urls ?? null) as ScrapingUrls | null;
}

export type UpdateSourcesResult =
  | { ok: true }
  | { ok: false; reason: "not_in_supabase" | "db_error"; message: string };

/**
 * Persist updated scraping_urls for a competitor to Supabase.
 *
 * MERGE strategy: fetches existing scraping_urls first, then shallow-merges
 * our managed keys (financial, governance, news, linkedin) on top — preserving
 * any unrecognised legacy keys (e.g. hiring_locations, linkedin_jobs_url) that
 * other parts of the system may have written.
 *
 * Returns a typed result instead of throwing so callers can handle
 * mock-only competitors gracefully.
 */
export async function updateCompetitorSources(
  competitorId: string,
  scrapingUrls: ScrapingUrls,
): Promise<UpdateSourcesResult> {
  dbg("updateCompetitorSources → competitorId", competitorId);
  dbg("updateCompetitorSources → incoming scrapingUrls", JSON.stringify(scrapingUrls, null, 2));

  const supabase = await createServiceRoleClient();

  // Resolve slug → real UUID
  const uuid = await resolveCompetitorUuid(supabase, competitorId);
  if (!uuid) {
    const message = `Competitor "${competitorId}" doesn't exist in Supabase yet. Add it via the Add Competitor flow first.`;
    dbg("updateCompetitorSources → not_in_supabase", competitorId);
    return { ok: false, reason: "not_in_supabase", message };
  }

  dbg("updateCompetitorSources → using UUID", uuid);

  // Fetch existing scraping_urls so we can merge instead of replace
  const { data: existing } = await (supabase as any)
    .from("competitors")
    .select("scraping_urls")
    .eq("id", uuid)
    .single();

  const existingUrls: Record<string, unknown> =
    (typeof existing?.scraping_urls === "object" && existing.scraping_urls !== null)
      ? existing.scraping_urls as Record<string, unknown>
      : {};

  // Merge: preserve all existing keys, overwrite only our managed ones
  const merged = { ...existingUrls, ...scrapingUrls };

  dbg("updateCompetitorSources → existing keys preserved", Object.keys(existingUrls).filter(k => !(k in scrapingUrls)));
  dbg("updateCompetitorSources → merged result", JSON.stringify(merged, null, 2));

  const { error } = await (supabase as any)
    .from("competitors")
    .update({ scraping_urls: merged })
    .eq("id", uuid);

  if (error) {
    console.error("updateCompetitorSources error:", error);
    return { ok: false, reason: "db_error", message: error.message };
  }

  dbg("updateCompetitorSources → saved OK for UUID", uuid);
  return { ok: true };
}

type WorkspaceDashboardCompetitor = {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  domain: string | null;
  description: string | null;
  website: string | null;
  provider_type: string;
  status: string;
  logo_url: string | null;
  is_primary: boolean;
  is_tracked: boolean;
  external_reference: string | null;
  core_services: string[];
  key_markets: string[];
  scraping_urls: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

/**
 * Read competitors from the signed-in user's active workspace.
 * RLS enforces membership; the client-provided organization ID is also
 * checked against the server-resolved tenant before any query is executed.
 */
export async function fetchAllCompetitors(organizationId?: string | null): Promise<WorkspaceDashboardCompetitor[]> {
  dbg("fetchAllCompetitors → orgId", organizationId);
  const tenant = await resolveTenant();
  const requestedOrganizationId = organizationId ?? tenant?.id ?? null;
  if (!tenant || !requestedOrganizationId || tenant.id !== requestedOrganizationId) return [];

  const supabase = await createServerSupabaseClient();
  const database = supabase as unknown as SupabaseClient;
  const { data, error } = await database
    .from("competitors")
    .select("id, organization_id, name, slug, domain, description, website, provider_type, status, logo_url, is_primary, is_tracked, external_reference, core_services, key_markets, scraping_urls, created_at, updated_at")
    .eq("organization_id", tenant.id)
    .order("is_primary", { ascending: false })
    .order("name");

  if (error) {
    console.error("Error fetching workspace competitors:", error);
    throw new Error(error.message);
  }

  dbg("fetchAllCompetitors → count", data?.length);
  return (data ?? []) as unknown as WorkspaceDashboardCompetitor[];
}

import { getCompetitorIntelligence } from "@/lib/intelligence/getCompetitorIntelligence";

export async function refreshCompetitorIntelligence(competitorId: string) {
  dbg("refreshCompetitorIntelligence → competitorId", competitorId);
  return await getCompetitorIntelligence(competitorId);
}
