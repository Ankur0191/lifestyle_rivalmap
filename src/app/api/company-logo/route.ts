import type { NextRequest } from "next/server";

const LOGO_CACHE_SECONDS = 60 * 60 * 24 * 30;
const MISSING_CACHE_SECONDS = 60 * 60 * 24 * 7;
const TEMPORARY_CACHE_SECONDS = 60 * 60;
const LOGO_IMAGE_SIZE = 128;

function isValidDomain(domain: string): boolean {
  const labels = domain.split(".");
  if (domain.length > 253 || labels.length < 2) return false;
  if (!/^[a-z]{2,63}$/.test(labels[labels.length - 1] ?? "")) return false;
  return labels.every((label) =>
    label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  );
}

function normalizeCompanyName(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 120);
}

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
    };
    return entities[character] ?? character;
  });
}

function makeInitials(name: string): string {
  const words = name.replace(/[+®™]/g, "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function initialsSvg(name: string): string {
  const initials = escapeXml(makeInitials(name));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="20" fill="#EEF2F7"/><text x="64" y="72" text-anchor="middle" dominant-baseline="middle" fill="#334155" font-family="Arial,sans-serif" font-size="42" font-weight="700">${initials}</text></svg>`;
}

function svgFallback(name: string, maxAge: number, reason: string) {
  return new Response(initialsSvg(name), {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=3600`,
      "X-Logo-Source": "rivalmap-initials-fallback",
      "X-Logo-Fallback-Reason": reason,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function createLogoUrl(path: string, token: string): URL {
  const url = new URL(`https://img.logo.dev/${path}`);
  url.searchParams.set("token", token);
  url.searchParams.set("size", String(LOGO_IMAGE_SIZE));
  url.searchParams.set("format", "png");
  url.searchParams.set("theme", "light");
  // A 404 lets the route try the alternate company-name lookup instead of
  // receiving a Logo.dev monogram with a successful 200 response.
  url.searchParams.set("fallback", "404");
  return url;
}

async function getLogoImage(url: URL) {
  let lastStatus = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      // Do not persist transient 401/403/429/5xx responses in Next's data
      // cache. Successful logo responses are cached by the route's Cache-Control
      // header; temporary upstream failures must be eligible for a clean retry.
      const response = await fetch(url.toString(), {
        cache: "no-store",
        headers: { Accept: "image/png,image/*;q=0.9,*/*;q=0.5" },
        signal: AbortSignal.timeout(9000),
      });
      lastStatus = response.status;
      const contentType = response.headers.get("content-type") ?? "";
      if (response.ok && /^image\/(png|webp|jpeg)(;|$)/i.test(contentType)) {
        const image = await response.arrayBuffer();
        if (image.byteLength > 0 && image.byteLength <= 1048576) return { image, contentType, etag: response.headers.get("etag") };
      }
      // A missing domain is a lookup miss, not a transient transport failure.
      if (response.status === 404) break;
      // Briefly retry rate limits and upstream errors once.
      if (![401, 403, 408, 425, 429, 500, 502, 503, 504].includes(response.status)) break;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 180));
    } catch {
      lastStatus = 0;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 180));
    }
  }
  return { image: null, contentType: "", etag: null, status: lastStatus };
}

/**
 * Shared logo proxy:
 * - Tries the canonical company domain first.
 * - Retries via Logo.dev's company-name lookup if the domain has no logo.
 * - Caches successful brand assets for 30 days.
 * - Negative-caches missing logos for 7 days and temporary service failures for 1 hour.
 */
export async function GET(request: NextRequest) {
  const rawDomain = (request.nextUrl.searchParams.get("domain") ?? "").trim().toLowerCase();
  let domain = rawDomain;
  try {
    if (rawDomain) domain = new URL(/^https?:\/\//i.test(rawDomain) ? rawDomain : "https://" + rawDomain).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    domain = "";
  }
  const name = normalizeCompanyName(request.nextUrl.searchParams.get("name") ?? "");

  if ((!domain || !isValidDomain(domain)) && !name) {
    return Response.json({ error: "A valid company domain or company name is required." }, { status: 400 });
  }

  const token = process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN?.trim();
  if (!token || !token.startsWith("pk_")) {
    const fallback = svgFallback(name || domain, 0, "logo-service-not-configured");
    fallback.headers.set("Cache-Control", "no-store");
    return fallback;
  }

  const lookups: Array<{ path: string; source: string }> = [];
  if (domain && isValidDomain(domain)) lookups.push({ path: domain, source: "domain" });
  if (name) lookups.push({ path: `name/${encodeURIComponent(name)}`, source: "company-name" });

  let sawTransientFailure = false;
  for (const lookup of lookups) {
    const result = await getLogoImage(createLogoUrl(lookup.path, token));
    if (result.image) {
      const headers = new Headers({
        "Content-Type": result.contentType || "image/png",
        "Cache-Control": `public, max-age=${LOGO_CACHE_SECONDS}, s-maxage=${LOGO_CACHE_SECONDS}, stale-while-revalidate=604800`,
        "X-Logo-Source": `logo-dev-${lookup.source}`,
        "X-Content-Type-Options": "nosniff",
      });
      if (result.etag) headers.set("ETag", result.etag);
      return new Response(result.image, { status: 200, headers });
    }
    if (!result.status || [401, 402, 403, 408, 425, 429, 500, 502, 503, 504].includes(result.status)) {
      sawTransientFailure = true;
    }
  }

  return svgFallback(
    name || domain,
    sawTransientFailure ? TEMPORARY_CACHE_SECONDS : MISSING_CACHE_SECONDS,
    sawTransientFailure ? "logo-service-temporary-failure" : "logo-not-found"
  );
}
