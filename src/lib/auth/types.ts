/**
 * Auth type definitions — safe to import in both Server and Client components.
 * No next/headers, no supabase/ssr, no server-only imports.
 */

export interface ServerUser {
  id: string;
  email: string | undefined;
  member: {
    id: string;
    role: string;
    organizationId: string;
    profile: {
      id: string;
      fullName: string | null;
      avatarUrl: string | null;
    };
  } | null;
}

/** Derive initials from a full name or email fallback */
export function getInitials(name: string | null, email?: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  return (email ?? "?").slice(0, 2).toUpperCase();
}
