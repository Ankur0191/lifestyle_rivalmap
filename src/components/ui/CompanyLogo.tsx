/**
 * CompanyLogo — RivalMap design primitive
 *
 * Renders a company logo using the following fallback sequence:
 *   1. logo_url (custom override stored in Supabase competitors.logo_url)
 *   2. Logo.dev CDN image derived from competitor.domain
 *   3. Generated initials (never a broken-image icon)
 *
 * The NEXT_PUBLIC_LOGO_DEV_TOKEN is the publishable key — safe for client use.
 * LOGO_DEV_SECRET_KEY is NEVER referenced here or in any client component.
 */

"use client";

import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";

// ── Initials generator ────────────────────────────────────────────────────────
function getInitials(name: string): string {
  // Strip special chars like +, ®, ™, punctuation
  const clean = name.replace(/[+®™]/g, "").trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  // For 2 words: first letter of each
  if (words.length === 2) return (words[0][0] + words[1][0]).toUpperCase();
  // For 3+ words: first letter of first two meaningful words
  return (words[0][0] + words[1][0]).toUpperCase();
}

// Deterministic background color from company name (no randomness = no hydration mismatch)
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
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return INITIALS_COLORS[Math.abs(hash) % INITIALS_COLORS.length];
}

// ── Logo.dev URL builder ──────────────────────────────────────────────────────
function buildLogoDevUrl(domain: string, size: number): string {
  const token = process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN;
  if (!token || !domain) return "";
  // Use power-of-2 sizes that Logo.dev CDN caches efficiently
  const cdnSize = size <= 32 ? 64 : size <= 64 ? 128 : 256;
  return `https://img.logo.dev/${domain}?token=${token}&size=${cdnSize}&format=png&fallback=monogram`;
}

// ── Props ─────────────────────────────────────────────────────────────────────
export type CompanyLogoProps = {
  /** Company display name (used for initials fallback + alt text) */
  name: string;
  /** Primary domain — drives the Logo.dev CDN lookup */
  domain?: string | null;
  /** Optional Supabase logo_url override — takes priority over domain */
  logoUrl?: string | null;
  /** Container size in pixels (default: 40) */
  size?: number;
  /** Extra className on the outer container */
  className?: string;
  /** For use in dense tables — reduces internal padding */
  compact?: boolean;
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function CompanyLogo({
  name,
  domain,
  logoUrl,
  size = 40,
  className,
  compact = false,
}: CompanyLogoProps) {
  // Resolve the image source with fallback chain
  const resolvedSrc = logoUrl || (domain ? buildLogoDevUrl(domain, size) : "");

  console.log("[CompanyLogo Debug]", { 
    name, 
    domain, 
    token: process.env.NEXT_PUBLIC_LOGO_DEV_TOKEN ? "present" : "missing",
    resolvedSrc 
  });

  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const handleError = useCallback((e: any) => {
    console.error("[CompanyLogo Error]", { name, src: resolvedSrc, event: e });
    setImgError(true);
  }, [name, resolvedSrc]);

  const handleLoad = useCallback(() => {
    console.log("[CompanyLogo Loaded]", { name, src: resolvedSrc });
    setImgLoaded(true);
  }, [name, resolvedSrc]);

  const initials = getInitials(name);
  const color = getColorForName(name);
  const showImage = !imgError && !!resolvedSrc;

  // Internal image padding — slightly tighter for compact/table use
  const innerPadding = compact ? 2 : Math.max(4, Math.round(size * 0.1));
  const borderRadius = compact ? 6 : Math.max(8, Math.round(size * 0.22));
  const fontSize = compact
    ? Math.max(8, Math.round(size * 0.38))
    : Math.max(10, Math.round(size * 0.38));

  return (
    <div
      className={cn(
        "relative shrink-0 flex items-center justify-center overflow-hidden border",
        "bg-white border-gray-200/80",
        className
      )}
      style={{
        width: size,
        height: size,
        borderRadius,
        boxShadow: compact
          ? "none"
          : "0 1px 4px rgba(0,0,0,0.06), inset 0 0 0 1px rgba(0,0,0,0.04)",
      }}
      title={name}
      aria-label={`${name} logo`}
    >
      {/* Initials layer — always rendered as base, hidden by loaded image */}
      <div
        className="absolute inset-0 flex items-center justify-center font-black select-none"
        style={{
          background: color.bg,
          color: color.text,
          fontSize,
          letterSpacing: "0.02em",
          opacity: showImage && imgLoaded ? 0 : 1,
          transition: "opacity 0.2s ease",
        }}
      >
        {initials}
      </div>

      {/* Logo image — fades in over initials once loaded */}
      {showImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedSrc}
          alt={`${name} logo`}
          onError={handleError}
          onLoad={handleLoad}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain"
          style={{
            padding: innerPadding,
            opacity: imgLoaded ? 1 : 0,
            transition: "opacity 0.2s ease",
          }}
        />
      )}
    </div>
  );
}
