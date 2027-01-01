/**
 * CompanyLogo — shared RivalMap logo primitive.
 *
 * Source order:
 * 1. A user-supplied logo override (when it is not a Logo.dev URL).
 * 2. Logo.dev domain lookup through the shared same-origin, month-cached route.
 * 3. Logo.dev company-name lookup through the same route.
 * 4. Deterministic initials fallback.
 *
 * Failed sources are skipped independently; one stale logo_url cannot suppress
 * a working domain or name lookup.
 */
"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  const clean = name.replace(/[+®™]/g, "").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

const INITIALS_COLORS = [
  { bg: "#A05AFF", text: "#fff" },
  { bg: "#1BCFB4", text: "#fff" },
  { bg: "#4BCBEB", text: "#fff" },
  { bg: "#9E58FF", text: "#fff" },
  { bg: "#F5A623", text: "#fff" },
  { bg: "#E64A19", text: "#fff" },
  { bg: "#3F51B5", text: "#fff" },
  { bg: "#009688", text: "#fff" },
];

function getColorForName(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return INITIALS_COLORS[Math.abs(hash) % INITIALS_COLORS.length];
}

function logoDevDomainFromUrl(value?: string | null): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.hostname.toLowerCase() !== "img.logo.dev") return null;
    const domain = parsed.pathname.split("/").filter(Boolean)[0];
    return domain && /^[a-z0-9.-]+$/i.test(domain) ? domain.toLowerCase() : null;
  } catch {
    return null;
  }
}

function isSupabaseStoredLogo(value?: string | null): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.hostname.endsWith(".supabase.co") &&
      url.pathname.includes("/storage/v1/object/public/company-logos/");
  } catch {
    return false;
  }
}

function normalizeDomain(value?: string | null): string | null {
  if (!value?.trim()) return null;
  try {
    const raw = value.trim();
    const parsed = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    return host.includes(".") ? host : null;
  } catch {
    return null;
  }
}

function buildStoredLogoUrl(domain: string | null, name: string, companyId?: string | null): string {
  const params = new URLSearchParams({ name: name.trim() });
  if (domain) params.set("domain", domain);
  if (companyId) params.set("id", companyId);
  return "/api/company-logo/stored?" + params.toString();
}

function buildStoredNameUrl(name: string): string {
  const params = new URLSearchParams({ name: name.trim() });
  return "/api/company-logo/stored?" + params.toString();
}

function buildCachedLogoUrl(domain: string, name: string): string {
  const params = new URLSearchParams({ domain: domain.trim().toLowerCase(), name: name.trim() });
  return `/api/company-logo?${params.toString()}`;
}

function buildCachedNameUrl(name: string): string {
  const params = new URLSearchParams({ name: name.trim() });
  return `/api/company-logo?${params.toString()}`;
}

export type CompanyLogoProps = {
  name: string;
  companyId?: string | null;
  domain?: string | null;
  logoUrl?: string | null;
  size?: number;
  className?: string;
  compact?: boolean;
  lookupOnly?: boolean;
};

function CompanyLogo({
  name,
  companyId,
  domain,
  logoUrl,
  size = 40,
  className,
  compact = false,
  lookupOnly = false,
}: CompanyLogoProps) {
  const sources = useMemo(() => {
    const result: string[] = [];
    const storedLogoDevDomain = logoDevDomainFromUrl(logoUrl);
    const logoIsSupabaseStorage = isSupabaseStoredLogo(logoUrl);
    const cleanDomain = normalizeDomain(domain);

    // User-supplied image overrides remain first. Logo.dev and Supabase URLs
    // are resolved through our own routes so repeated company views share one
    // canonical source and one fallback sequence.
    if (logoUrl && !storedLogoDevDomain && !logoIsSupabaseStorage) {
      const isHttp = /^https?:\/\//i.test(logoUrl);
      const isSameOriginAsset = logoUrl.startsWith("/");
      if (isHttp || isSameOriginAsset) result.push(logoUrl);
    }

    // Prefer the exact tenant-owned competitor row. This prevents a domain
    // alias, URL-form domain, or duplicate company name from selecting a
    // different/missing stored image in another component.
    if (!lookupOnly && (companyId || cleanDomain)) result.push(buildStoredLogoUrl(cleanDomain, name, companyId));
    else if (!lookupOnly && name.trim()) result.push(buildStoredNameUrl(name));

    // Keep the public storage URL as a secondary fallback for legacy rows.
    if (logoIsSupabaseStorage && logoUrl) result.push(logoUrl);

    const domains = [storedLogoDevDomain, cleanDomain]
      .filter((value): value is string => !!value);
    for (const candidate of domains) result.push(buildCachedLogoUrl(candidate, name));

    if (name.trim()) result.push(buildCachedNameUrl(name));
    return [...new Set(result)];
  }, [companyId, domain, logoUrl, name, lookupOnly]);

  const sourceKey = sources.join("|");
  const [imageState, setImageState] = useState({ sourceKey: "", sourceIndex: 0, loaded: false });
  // Derive initial state from the current source key. This avoids rendering a
  // new company with the previous company's failed source index for one frame.
  const sourceIndex = imageState.sourceKey === sourceKey ? imageState.sourceIndex : 0;
  const imgLoaded = imageState.sourceKey === sourceKey && imageState.loaded;

  const activeSrc = sources[sourceIndex] ?? "";
  const handleError = useCallback(() => {
    setImageState((current) => ({
      sourceKey,
      sourceIndex: Math.min((current.sourceKey === sourceKey ? current.sourceIndex : 0) + 1, sources.length),
      loaded: false,
    }));
  }, [sourceKey, sources.length]);
  const handleLoad = useCallback(() => {
    setImageState((current) => ({
      sourceKey,
      sourceIndex: current.sourceKey === sourceKey ? current.sourceIndex : sourceIndex,
      loaded: true,
    }));
  }, [sourceKey, sourceIndex]);

  const initials = getInitials(name);
  const color = getColorForName(name);
  const innerPadding = compact ? 2 : Math.max(4, Math.round(size * 0.1));
  const borderRadius = compact ? 6 : Math.max(8, Math.round(size * 0.22));
  const fontSize = compact ? Math.max(8, Math.round(size * 0.38)) : Math.max(10, Math.round(size * 0.38));

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden border",
        "border-gray-200/80 bg-white",
        className
      )}
      style={{
        width: size,
        height: size,
        borderRadius,
        boxShadow: compact ? "none" : "0 1px 4px rgba(0,0,0,0.06), inset 0 0 0 1px rgba(0,0,0,0.04)",
      }}
      title={name}
      aria-label={`${name} logo`}
    >
      <span
        className="absolute inset-0 flex select-none items-center justify-center font-black"
        style={{
          background: color.bg,
          color: color.text,
          fontSize,
          letterSpacing: "0.02em",
          opacity: activeSrc && imgLoaded ? 0 : 1,
        }}
      >
        {initials}
      </span>
      {activeSrc && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          loading="lazy"
          decoding="async"
          key={activeSrc}
          src={activeSrc}
          alt={`${name} logo`}
          onError={handleError}
          onLoad={handleLoad}
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
          style={{
            padding: innerPadding,
            opacity: imgLoaded ? 1 : 0,
            transition: "opacity 0.15s ease",
          }}
        />
      )}
    </span>
  );
}

export default memo(CompanyLogo);
