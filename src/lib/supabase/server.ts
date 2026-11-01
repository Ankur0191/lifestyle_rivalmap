/**
 * Supabase server-side client.
 * For use in Next.js Server Components, Route Handlers, and Server Actions.
 *
 * HOW TO ACTIVATE: same as client.ts — set env vars in .env.local.
 *
 * This uses cookies() for session management (Supabase SSR pattern).
 * The returned client is fully typed against Database.
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export const SUPABASE_CONFIGURED = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

/**
 * Creates a typed Supabase server client with cookie-based session management.
 * Must be called inside a Server Component, Route Handler, or Server Action.
 *
 * @throws {Error} if SUPABASE_CONFIGURED is false.
 */
export async function createServerSupabaseClient() {
  if (!SUPABASE_CONFIGURED) {
    throw new Error(
      "[RivalMap] Supabase is not configured. " +
      "Copy .env.local.example to .env.local and fill in your credentials."
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) =>
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          ),
      },
    }
  );
}

/**
 * Creates a Supabase server client using the service role key.
 * Use ONLY in admin/seed contexts — never expose to users.
 *
 * @throws {Error} if service role key is missing.
 */
export async function createServiceRoleClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("[RivalMap] SUPABASE_SERVICE_ROLE_KEY is not set.");
  }

  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
