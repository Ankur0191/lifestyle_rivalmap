/**
 * Tenant resolution — SERVER ONLY (Server Components / Route Handlers).
 *
 * Reads x-hostname from the request headers (set by middleware) and
 * resolves the matching organization from Supabase.
 *
 * Resolution order:
 *   1. localhost / 127.0.0.1 → NEXT_PUBLIC_DEV_TENANT_SUBDOMAIN or first org
 *   2. root domain           → null (platform-level, no tenant)
 *   3. <sub>.domain          → org by subdomain column
 *
 * NOTE: Cannot be used in Edge middleware — imports next/headers.
 * Middleware forwards hostname via x-hostname header instead.
 */
import "server-only";
import { headers } from "next/headers";
import { createServiceRoleClient } from "@/lib/supabase/server";

export interface TenantInfo {
  id: string;
  name: string;
  slug: string;
  subdomain: string;
}

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "";
const DEV_SUBDOMAIN = process.env.NEXT_PUBLIC_DEV_TENANT_SUBDOMAIN ?? "";

export async function resolveTenant(): Promise<TenantInfo | null> {
  try {
    const headerStore = await headers();
    // x-hostname is forwarded by middleware; fall back to HOST header
    const hostname =
      headerStore.get("x-hostname") ??
      (headerStore.get("host") ?? "").split(":")[0];

    const host = hostname.split(":")[0];

    const isLocal =
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.endsWith(".localhost");

    let subdomain: string | null = null;

    if (isLocal) {
      subdomain = DEV_SUBDOMAIN || null;
    } else if (ROOT_DOMAIN && host === ROOT_DOMAIN) {
      return null; // Root domain — no tenant
    } else if (ROOT_DOMAIN) {
      subdomain = host.replace(`.${ROOT_DOMAIN}`, "");
    }

    const supabase = await createServiceRoleClient();

    // Explicit typed intermediate — Database type may not include all columns yet
    type OrgRow = {
      id: string;
      name: string;
      slug: string;
      subdomain: string | null;
    };

    if (subdomain) {
      const { data: matchedTenant } = await (supabase
        .from("organizations")
        .select("id, name, slug, subdomain")
        .eq("subdomain", subdomain)
        .maybeSingle() as unknown as Promise<{ data: OrgRow | null; error: unknown }>);

      // demo.rivalmap.ai is the shared demo hostname, not a tenant-specific
      // subdomain. Resolve it to the explicitly configured demo tenant so
      // client hooks receive an organizationId instead of silently disabling
      // live Hiring/Technology/LinkedIn queries.
      let data = matchedTenant;
      if (!data && subdomain === "demo") {
        const demoTenantSlug = process.env.NEXT_PUBLIC_DEMO_TENANT_SLUG ?? "aspire-lifestyles";
        const { data: demoTenant } = await (supabase
          .from("organizations")
          .select("id, name, slug, subdomain")
          .eq("slug", demoTenantSlug)
          .maybeSingle() as unknown as Promise<{ data: OrgRow | null; error: unknown }>);
        data = demoTenant;
      }

      if (!data) return null;
      return { id: data.id, name: data.name, slug: data.slug, subdomain: data.subdomain ?? data.slug };
    }

    // Local dev without DEV_SUBDOMAIN: grab first org
    const { data: first } = await (supabase
      .from("organizations")
      .select("id, name, slug, subdomain")
      .limit(1)
      .maybeSingle() as unknown as Promise<{ data: OrgRow | null; error: unknown }>);

    if (!first) return null;
    return { id: first.id, name: first.name, slug: first.slug, subdomain: first.subdomain ?? first.slug };
  } catch {
    return null;
  }
}
