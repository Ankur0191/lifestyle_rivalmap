import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 25;

const BUCKET = "company-logos";
const LOGO_SIZE = 128;

type CompetitorToSync = {
  id: string;
  name: string;
  domain: string | null;
  website: string | null;
  logo_storage_path: string | null;
};

function normalizeDomain(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  const raw = value.trim();
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    const domain = url.hostname.toLowerCase().replace(/^www\./, "");
    if (domain.length > 253 || !domain.includes(".")) return null;
    if (!domain.split(".").every((part) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(part))) return null;
    return domain;
  } catch {
    return null;
  }
}

function logoUrl(path: string, token: string): string {
  const url = new URL(`https://img.logo.dev/${path}`);
  url.searchParams.set("token", token);
  url.searchParams.set("size", String(LOGO_SIZE));
  url.searchParams.set("format", "png");
  url.searchParams.set("theme", "light");
  url.searchParams.set("fallback", "404");
  return url.toString();
}

async function fetchLogo(company: CompetitorToSync, token: string): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  const domain = normalizeDomain(company.domain) ?? normalizeDomain(company.website);
  const lookups = [
    ...(domain ? [domain] : []),
    ...(company.name.trim() ? [`name/${encodeURIComponent(company.name.trim())}`] : []),
  ];

  for (const lookup of lookups) {
    try {
      const response = await fetch(logoUrl(lookup, token), {
        cache: "no-store",
        headers: { Accept: "image/png,image/*;q=0.9" },
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) continue;
      const contentType = response.headers.get("content-type") ?? "";
      if (!/^image\/(png|webp|jpeg)(;|$)/i.test(contentType)) continue;
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!bytes.byteLength || bytes.byteLength > 1024 * 1024) continue;
      return { bytes, contentType: contentType.toLowerCase().includes("webp") ? "image/webp" : contentType.toLowerCase().includes("jpeg") ? "image/jpeg" : "image/png" };
    } catch {
      // Try the next Logo.dev lookup without failing the whole batch.
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    if (request.headers.get("sec-fetch-site") !== "same-origin" ||
        request.headers.get("content-type") !== "application/json") return new Response(null, {status:403});
    const body = await request.json() as { organizationId?: string; offset?: number; limit?: number };
    const organizationId = String(body.organizationId ?? "");
    const offset = Math.max(0, Math.floor(Number(body.offset ?? 0)));
    const limit = Math.min(8, Math.max(1, Math.floor(Number(body.limit ?? 4))));
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(organizationId)) {
      return NextResponse.json({ error: "A valid workspace is required." }, { status: 400 });
    }

    const authClient = await createServerSupabaseClient();
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { data: membership, error: membershipError } = await authClient
      .from("organization_members")
      .select("organization_id")
      .eq("organization_id", organizationId)
      .eq("user_id", authData.user.id)
      .maybeSingle();
    if (membershipError || !membership) {
      return NextResponse.json({ error: "Workspace access denied." }, { status: 403 });
    }

    const token = process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN?.trim();
    if (!token?.startsWith("pk_")) {
      return NextResponse.json({ error: "Logo.dev is not configured." }, { status: 503 });
    }

    const service = await createServiceRoleClient();
    const { data: allCompetitors, error: competitorsError, count } = await service
      .from("competitors")
      .select("id,name,domain,website,logo_storage_path", { count: "exact" })
      .eq("organization_id", organizationId)
      .eq("is_tracked", true)
      .order("id", { ascending: true });

    if (competitorsError) {
      return NextResponse.json({ error: "Could not load workspace competitors.", detail: competitorsError.message }, { status: 500 });
    }

    const total = count ?? allCompetitors?.length ?? 0;
    const rows = ((allCompetitors ?? []) as CompetitorToSync[]).slice(offset, offset + limit);
    if (!rows.length) {
      return NextResponse.json({ processed: 0, synced: 0, failures: 0, total, nextOffset: offset, done: true });
    }

    const results = await Promise.all(rows.map(async (company) => {
      // A saved path is not proof that the object still exists. Verify it so
      // deleted or unreadable Storage objects can be repaired automatically.
      if (company.logo_storage_path?.startsWith(`${organizationId}/${company.id}.`)) {
        const { data: existingLogo, error: existingLogoError } = await service.storage
          .from(BUCKET)
          .download(company.logo_storage_path);
        if (!existingLogoError && existingLogo && existingLogo.size > 0) return "existing" as const;
      }

      const image = await fetchLogo(company, token);
      if (!image) return "missing" as const;

      const extension = image.contentType === "image/webp" ? "webp" : image.contentType === "image/jpeg" ? "jpg" : "png";
      const objectPath = `${organizationId}/${company.id}.${extension}`;
      const { error: uploadError } = await service.storage.from(BUCKET).upload(objectPath, image.bytes, {
        contentType: image.contentType,
        cacheControl: "31536000",
        upsert: true,
      });
      if (uploadError) return "failed" as const;

      const { error: updateError } = await service
        .from("competitors")
        .update({
          logo_storage_path: objectPath,
          logo_updated_at: new Date().toISOString(),
        })
        .eq("organization_id", organizationId)
        .eq("id", company.id);
      if (updateError) return "failed" as const;
      return "synced" as const;
    }));

    const nextOffset = offset + rows.length;
    return NextResponse.json({
      processed: rows.length,
      synced: results.filter((value) => value === "synced").length,
      alreadyStored: results.filter((value) => value === "existing").length,
      failures: results.filter((value) => value === "failed" || value === "missing").length,
      total,
      nextOffset,
      done: nextOffset >= total,
    });
  } catch (error) {
    console.error("[RivalMap] Company logo synchronization failed.", error);
    return NextResponse.json({ error: "Company logo synchronization failed." }, { status: 500 });
  }
}
