/**
 * Resolve the signed-in user's active workspace.
 *
 * Workspace selection is membership-based, not inferred from a hostname or
 * service-role lookup. This keeps tenant discovery subject to the same RLS
 * policies as the rest of the application and supports users who later belong
 * to more than one company workspace.
 */
import "server-only";
import {requestIdentity} from "@/lib/auth/requestIdentity";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface TenantInfo {
  id: string;
  name: string;
  slug: string;
  /** Kept as an alias for older UI components that still display subdomain. */
  subdomain: string;
  industry: string;
  region: string | null;
  timezone: string;
}

type MembershipRow = {
  organization_id: string;
};

type OrganizationRow = {
  id: string;
  name: string;
  slug: string;
  industry: string;
  region: string | null;
  timezone: string;
};

export async function resolveTenant(): Promise<TenantInfo | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: userError,
    } = await requestIdentity();

    if (userError || !user) return null;

    // The legacy hand-maintained app types predate the multi-tenant schema.
    // Supabase still performs the request with the current user's cookies and
    // PostgreSQL RLS; this cast only avoids stale compile-time table metadata.
    const database = supabase as unknown as SupabaseClient;

    const [{ data: preferences },{ data: memberships }] = await Promise.all([(database
      .from("user_preferences")
      .select("default_organization_id")
      .eq("user_id", user.id)
      .maybeSingle() as unknown as Promise<{
        data: { default_organization_id: string | null } | null;
        error: unknown;
      }>), (database
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(2) as unknown as Promise<{
        data: MembershipRow[] | null;
        error: unknown;
      }>)]);

    const activeMemberships = memberships ?? [];
    const preferredId = preferences?.default_organization_id ?? null;
    const hasPreferredMembership = Boolean(
      preferredId && activeMemberships.some((item) => item.organization_id === preferredId)
    );

    // A saved default is used only when the current user still has active
    // membership in it. Otherwise a single active workspace is safe to infer.
    const organizationId = hasPreferredMembership
      ? preferredId
      : activeMemberships.length === 1
        ? activeMemberships[0].organization_id
        : null;

    if (!organizationId) return null;

    const { data: organization, error: organizationError } = await (database
      .from("organizations")
      .select("id, name, slug, industry, region, timezone")
      .eq("id", organizationId)
      .maybeSingle() as unknown as Promise<{
        data: OrganizationRow | null;
        error: unknown;
      }>);

    if (organizationError || !organization) return null;

    return {
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      subdomain: organization.slug,
      industry: organization.industry,
      region: organization.region,
      timezone: organization.timezone,
    };
  } catch {
    return null;
  }
}
