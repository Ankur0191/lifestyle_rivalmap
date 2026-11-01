/**
 * getServerUser — SERVER ONLY.
 *
 * Returns the authenticated user + their org membership for the given tenantId.
 *
 * Usage (Server Component / layout):
 *   const tenant = await resolveTenant();
 *   const user   = await getServerUser(tenant?.id ?? null);
 *   if (!user) redirect('/login');
 */
import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ServerUser } from "./types";

export type { ServerUser } from "./types";
export { getInitials } from "./types";

export async function getServerUser(
  tenantId: string | null
): Promise<ServerUser | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    if (!tenantId) {
      return { id: user.id, email: user.email, member: null };
    }

    type MemberWithProfile = {
      id: string;
      role: string;
      organization_id: string;
      profiles: { id: string; full_name: string | null; avatar_url: string | null } | null;
    };

    const { data: member } = await (supabase
      .from("organization_members")
      .select(`id, role, organization_id, profiles ( id, full_name, avatar_url )`)
      .eq("user_id", user.id)
      .eq("organization_id", tenantId)
      .maybeSingle() as unknown as Promise<{ data: MemberWithProfile | null; error: unknown }>);

    return {
      id: user.id,
      email: user.email,
      member: member
        ? {
            id: member.id,
            role: member.role,
            organizationId: member.organization_id,
            profile: {
              id: member.profiles?.id ?? user.id,
              fullName: member.profiles?.full_name ?? null,
              avatarUrl: member.profiles?.avatar_url ?? null,
            },
          }
        : null,
    };
  } catch {
    return null;
  }
}
