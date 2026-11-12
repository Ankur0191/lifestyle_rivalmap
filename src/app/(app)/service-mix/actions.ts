"use server";

import { unstable_cache } from "next/cache";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import {
  SERVICE_AREA_PILLAR_MAP,
  EMPTY_SERVICE_MIX,
  type EvidenceConfidence,
  type PresenceLevel,
  type ServiceArea,
  type ServiceMixCompany,
  type ServiceMixEntry,
  type ServiceMixEvidenceSource,
  type ServiceMixPayload,
} from "@/data/serviceMix";

type MixRow = {
  id: string;
  competitor_id: string;
  service_area: string;
  presence_level: string;
  capabilities: string[] | null;
  evidence_summary: string | null;
  evidence_sources: unknown;
  confidence: string;
  checked_at: string;
  display_order: number;
};

type CompetitorRow = {
  id: string;
  name: string;
  slug: string;
  is_primary: boolean | null;
  is_tracked: boolean | null;
};

function readEvidenceSources(value: unknown): ServiceMixEvidenceSource[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item): ServiceMixEvidenceSource[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const source = item as Record<string, unknown>;
    const title = typeof source.title === "string" ? source.title.trim() : "";
    const url = typeof source.url === "string" ? source.url.trim() : "";
    const evidence = typeof source.evidence === "string" ? source.evidence.trim() : "";
    if (!title || !/^https?:\/\//i.test(url)) return [];
    return [{ title, url, evidence }];
  });
}

async function readWorkspaceServiceMix(
  organizationId: string,
  accessToken: string,
): Promise<ServiceMixPayload> {
  // Use the signed-in member's JWT with the public key, not a service-role
  // key. This lets Postgres RLS enforce the same tenant + pillar permissions
  // inside the cached read while avoiding a broad admin secret in Vercel.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !publicKey) {
    throw new Error("[RivalMap] Supabase public server configuration is missing.");
  }

  const supabase = createClient(supabaseUrl, publicKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const database = supabase as unknown as SupabaseClient;

  const { data: rawMix, error: mixError } = await database
    .from("competitor_service_mix")
    .select("id, competitor_id, service_area, presence_level, capabilities, evidence_summary, evidence_sources, confidence, checked_at, display_order")
    .eq("organization_id", organizationId)
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("service_area", { ascending: true });

  if (mixError) {
    throw new Error("Could not load sourced business service mix: " + mixError.message);
  }

  const rows = (rawMix ?? []) as MixRow[];
  if (rows.length === 0) return EMPTY_SERVICE_MIX;

  const competitorIds = Array.from(new Set(rows.map((row) => row.competitor_id)));
  const { data: rawCompetitors, error: competitorError } = await database
    .from("competitors")
    .select("id, name, slug, is_primary, is_tracked")
    .eq("organization_id", organizationId)
    .eq("is_tracked", true)
    .neq("status", "archived")
    .in("id", competitorIds);

  if (competitorError) {
    throw new Error("Could not load service mix companies: " + competitorError.message);
  }

  const competitorRows = (rawCompetitors ?? []) as CompetitorRow[];
  const competitorById = new Map(competitorRows.map((company) => [company.id, company]));
  const displayOrderById = new Map<string, number>();

  for (const row of rows) {
    const current = displayOrderById.get(row.competitor_id);
    if (current === undefined || row.display_order < current) {
      displayOrderById.set(row.competitor_id, row.display_order);
    }
  }

  const companies: ServiceMixCompany[] = competitorRows
    .filter((company) => displayOrderById.has(company.id))
    .map((company) => ({
      id: company.id,
      name: company.name,
      slug: company.slug,
      isPrimary: Boolean(company.is_primary),
      displayOrder: displayOrderById.get(company.id) ?? 100,
    }))
    .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));

  const entries: ServiceMixEntry[] = rows.flatMap((row): ServiceMixEntry[] => {
    const company = competitorById.get(row.competitor_id);
    if (!company || !(row.service_area in SERVICE_AREA_PILLAR_MAP)) return [];

    const serviceArea = row.service_area as ServiceArea;
    const sources = readEvidenceSources(row.evidence_sources);
    const allowedLevels: PresenceLevel[] = ["strong", "established", "limited", "not_evidenced"];
    const presence = allowedLevels.includes(row.presence_level as PresenceLevel)
      ? row.presence_level as PresenceLevel
      : "not_evidenced";
    const allowedConfidence: EvidenceConfidence[] = ["high", "medium", "low"];
    const confidence = allowedConfidence.includes(row.confidence as EvidenceConfidence)
      ? row.confidence as EvidenceConfidence
      : "low";

    return [{
      id: row.id,
      companyId: company.id,
      companySlug: company.slug,
      companyName: company.name,
      serviceArea,
      presence,
      capabilities: Array.isArray(row.capabilities) ? row.capabilities : [],
      evidenceSummary: row.evidence_summary ?? "",
      evidenceSources: sources,
      confidence,
      checkedAt: row.checked_at,
      relatedPillar: SERVICE_AREA_PILLAR_MAP[serviceArea],
      sourcesCount: sources.length,
    }];
  });

  const checkedAt = rows
    .map((row) => row.checked_at)
    .filter(Boolean)
    .sort()
    .at(-1) ?? null;

  return { companies, entries, checkedAt };
}

async function getCachedWorkspaceServiceMix(
  organizationId: string,
  accessToken: string,
): Promise<ServiceMixPayload> {
  const getCached = unstable_cache(
    async (memberAccessToken: string) =>
      readWorkspaceServiceMix(organizationId, memberAccessToken),
    ["business-service-mix-v2", organizationId],
    {
      revalidate: 15 * 60,
      tags: ["business-service-mix", `business-service-mix:${organizationId}`],
    },
  );

  // unstable_cache includes the function arguments in its cache key. The
  // member token therefore partitions entries by authenticated session as
  // well as by the explicit organization ID, preserving RLS isolation.
  return getCached(accessToken);
}

/**
 * Return sourced service positioning for the signed-in user's active workspace.
 * Tenant resolution happens outside the cache; the tenant ID is part of the
 * cache key and every database query is scoped to that same ID.
 */
export async function fetchBusinessServiceMix(): Promise<ServiceMixPayload> {
  const tenant = await resolveTenant();
  if (!tenant) return EMPTY_SERVICE_MIX;

  // Permission gate: evaluate this request with the signed-in cookie/JWT so
  // the table's RLS policy enforces business-client-intelligence:read before
  // any privileged cached read is allowed.
  const authenticatedClient = await createServerSupabaseClient();
  const authenticatedDatabase = authenticatedClient as unknown as SupabaseClient;
  const { data: { session }, error: sessionError } = await authenticatedClient.auth.getSession();
  if (sessionError || !session?.access_token) {
    throw new Error("Your sign-in session could not be verified for service mix access.");
  }

  const { data: readableRows, error: accessError } = await authenticatedDatabase
    .from("competitor_service_mix")
    .select("id")
    .eq("organization_id", tenant.id)
    .eq("is_active", true)
    .limit(1);

  if (accessError) {
    throw new Error("Could not verify service mix access: " + accessError.message);
  }

  // RLS returns no rows when the current member does not have pillar read
  // access (and a new workspace with no seed rows is also safely empty).
  if (!readableRows?.length) return EMPTY_SERVICE_MIX;

  return getCachedWorkspaceServiceMix(tenant.id, session.access_token);
}
