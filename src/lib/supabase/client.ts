/**
 * Supabase browser client.
 *
 * Uses the publishable key, with the legacy anon key supported as a fallback.
 * This client is safe for browser usage because all user data is protected by
 * PostgreSQL RLS. Never put a service-role key in a NEXT_PUBLIC_* variable.
 */

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);

/** Create this inside a Client Component, not at module scope. */
export function createClient() {
  if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) {
    throw new Error(
      "[RivalMap] Supabase is not configured. " +
      "Copy .env.local.example to .env.local and add the project URL and publishable key."
    );
  }

  return createBrowserClient<Database>(SUPABASE_URL, SUPABASE_PUBLIC_KEY);
}
