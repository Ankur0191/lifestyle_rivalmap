import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Supabase Auth PKCE callback handler.
 *
 * Exchanges the one-time `code` query param for a session cookie.
 * Supabase redirects here after:
 *   - Email confirmation on signup
 *   - Magic link login
 *   - OAuth provider callback
 *
 * This route MUST be in middleware's public path list (see middleware.ts).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = searchParams.get("next") ?? "/";

  if (code) {
    try {
      const supabase = await createServerSupabaseClient();
      await supabase.auth.exchangeCodeForSession(code);
    } catch {
      // Exchange failed — redirect to login with error hint
      return NextResponse.redirect(
        new URL(`/login?error=callback_failed`, origin)
      );
    }
  }

  return NextResponse.redirect(new URL(redirectTo, origin));
}
