import { NextRequest } from "next/server";
import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { resolveTenant } from "@/lib/tenant/resolveTenant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "company-logos";

function normalizeDomain(value: string | null | undefined): string | null {
  const raw = value?.trim().toLowerCase() ?? "";
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    const domain = url.hostname.replace(/^www\./, "");
    if (!domain.includes(".") || domain.length > 253) return null;
    if (!domain.split(".").every((part) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(part))) return null;
    return domain;
  } catch {
    return null;
  }
}

function normalizeName(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 120);
}

function normalizeNameKey(value: string): string {
  return normalizeName(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function missing() {
  return new Response(null, {
    status: 404,
    headers: {
      "Cache-Control": "private, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Serves the exact tenant-owned logo stored in Supabase.
 * Resolve by competitor ID first; domain and normalized name are compatibility
 * fallbacks for older UI callsites. Every lookup is constrained to the active
 * tenant after verifying the user's membership.
 */
export async function GET(request: NextRequest) {
  try {
    const tenant = await resolveTenant();
    if (!tenant) return missing();

    const auth = await createServerSupabaseClient();
    const { data: authData, error: authError } = await auth.auth.getUser();
    if (authError || !authData.user) return missing();

    const { data: membership, error: membershipError } = await auth
      .from("organization_members")
      .select("id")
      .eq("organization_id", tenant.id)
      .eq("user_id", authData.user.id)
      .maybeSingle();
    if (membershipError || !membership) return missing();

    const query = request.nextUrl.searchParams;
    const companyId = (query.get("id") ?? "").trim();
    const domain = normalizeDomain(query.get("domain"));
    const name = normalizeName(query.get("name") ?? "");
    if (!companyId && !domain && !name) return new Response(null, { status: 400 });

    const service = await createServiceRoleClient();
    const { data: companies, error: companyError } = await service
      .from("competitors")
      .select("id,name,domain,website,logo_storage_path")
      .eq("organization_id", tenant.id)
      .eq("is_tracked", true)
      .limit(500);

    if (companyError || !companies?.length) return missing();

    const rows = companies as Array<{
      id: string;
      name: string;
      domain: string | null;
      website: string | null;
      logo_storage_path: string | null;
    }>;

    const company =
      (companyId ? rows.find((row) => row.id === companyId) : undefined) ??
      (domain ? rows.find((row) =>
        normalizeDomain(row.domain) === domain || normalizeDomain(row.website) === domain
      ) : undefined) ??
      (name ? rows.find((row) => normalizeNameKey(row.name) === normalizeNameKey(name)) : undefined);

    if (!company?.logo_storage_path?.startsWith(`${tenant.id}/${company.id}.`)) return missing();

    const { data: image, error: downloadError } = await service.storage
      .from(BUCKET)
      .download(company.logo_storage_path);
    if (downloadError || !image) {
      console.error("[RivalMap] Stored competitor logo could not be read.", {
        organizationId: tenant.id,
        companyId: company.id,
        domain,
        error: downloadError?.message,
      });
      return missing();
    }

    const contentType = image.type || "image/png";
    if (!/^image\/(png|webp|jpeg)(;|$)/i.test(contentType)) return missing();
    const bytes = await image.arrayBuffer();
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, max-age=600, stale-while-revalidate=3600",
        "Vary": "Cookie",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    console.error("[RivalMap] Stored competitor logo route failed.", error);
    return missing();
  }
}
