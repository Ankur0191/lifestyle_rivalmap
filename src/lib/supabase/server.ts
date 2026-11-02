/**
 * Supabase server-side client.
 * For use in Next.js Server Components, Route Handlers, and Server Actions.
 *
 * Authentication is cookie-backed through @supabase/ssr. Prefer the
 * publishable key; the legacy anon key remains supported during migration.
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);

/**
 * Creates a typed Supabase server client with cookie-based session management.
 * Must be called inside a Server Component, Route Handler, or Server Action.
 */
export async function createServerSupabaseClient() {
  if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) {
    throw new Error(
      "[RivalMap] Supabase is not configured. " +
      "Copy .env.local.example to .env.local and add the project URL and publishable key."
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Components cannot always write cookies. The Next.js request
          // proxy refreshes the session and persists refreshed cookies instead.
        }
      },
    },
  });
}

/**
 * Creates a service-role client for isolated server-side administration only.
 * Never import this from a Client Component or expose its key in browser code.
 * User-facing reads and writes must use createServerSupabaseClient() so RLS
 * continues to enforce the authenticated user's permissions.
 */
export async function createServiceRoleClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !serviceRoleKey) {
    throw new Error("[RivalMap] Server-side Supabase admin credentials are not set.");
  }

  return createClient<Database>(SUPABASE_URL, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
