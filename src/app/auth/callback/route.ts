import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const FALLBACK_PATH = "/onboarding/claim";

function safeInternalPath(candidate: string | null): string {
  if (
    !candidate ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\")
  ) {
    return FALLBACK_PATH;
  }

  try {
    const base = "https://rivalmap.internal";
    const target = new URL(candidate, base);
    if (target.origin !== base) return FALLBACK_PATH;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return FALLBACK_PATH;
  }
}

/**
 * Supabase PKCE callback:
 * - Exchanges the short-lived authorization code for a cookie session.
 * - Accepts only same-origin relative destinations.
 * - Defaults to workspace onboarding after email confirmation.
 *
 * Never put a workspace claim token in this URL. The user enters it only
 * after authentication on the protected onboarding screen.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = safeInternalPath(searchParams.get("next"));

  if (!code || searchParams.has("error")) {
    return NextResponse.redirect(
      new URL("/login?error=callback_failed", origin)
    );
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(
        new URL("/login?error=callback_failed", origin)
      );
    }
  } catch {
    return NextResponse.redirect(
      new URL("/login?error=callback_failed", origin)
    );
  }

  return NextResponse.redirect(new URL(redirectTo, origin));
}
