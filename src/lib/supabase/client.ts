/**
 * Supabase browser client.
 *
 * Creates a real Supabase client when NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are present in the environment.
 *
 * HOW TO ACTIVATE:
 *   1. Copy .env.local.example → .env.local
 *   2. Fill in your project URL and anon key from Supabase Dashboard → Settings → API
 *   3. Restart the dev server (npm run dev)
 *   Done — real Supabase queries will replace mock data automatically.
 *
 * AUTH CONTRACT:
 *   - Identity source: auth.users (Supabase managed — no app-level password system)
 *   - App profile: public.profiles (keyed to auth.users.id, created on first sign-in)
 *   - Workspace access: organization_members.user_id → profiles.id → organization_id
 *   - RLS policies enforce organization scoping on all data tables server-side
 */

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

/**
 * true when Supabase env vars are configured.
 * Used by services to decide whether to attempt real API calls.
 */
export const SUPABASE_CONFIGURED = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

/**
 * Creates a typed Supabase browser client.
 * Call this inside client components — do NOT call at module scope.
 *
 * @throws {Error} if SUPABASE_CONFIGURED is false (guard with the flag first).
 */
export function createClient() {
  if (!SUPABASE_CONFIGURED) {
    throw new Error(
      "[RivalMap] Supabase is not configured. " +
      "Copy .env.local.example to .env.local and fill in your credentials."
    );
  }
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
