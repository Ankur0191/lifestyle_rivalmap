/**
 * getServerUser — SERVER ONLY.
 *
 * Resolves the authenticated identity, active workspace membership, profile,
 * and primary workspace role from the current multi-tenant schema.
 */
import "server-only";
import {requestIdentity} from "@/lib/auth/requestIdentity";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ServerUser } from "./types";

export type { ServerUser } from "./types";
export { getInitials } from "./types";

type MembershipRow = {
  id: string;
  organization_id: string;
  status: string;
  title: string | null;
};

type ProfileRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
};

type RoleAssignmentRow = {
  role_id: string;
};

type WorkspaceRoleRow = {
  code: string;
};

export async function getServerUser(
  tenantId: string | null
): Promise<ServerUser | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: userError,
    } = await requestIdentity();

    if (userError || !user) return null;

    if (!tenantId) {
      return { id: user.id, email: user.email, member: null };
    }

    // The checked-in legacy Database type predates the tenant foundation.
    // This typed cast changes no runtime privileges: calls still use the
    // authenticated cookie client and are enforced by RLS.
    const database = supabase as unknown as SupabaseClient;

    const { data: member, error: memberError } = await (database
      .from("organization_members")
      .select("id, organization_id, status, title")
      .eq("user_id", user.id)
      .eq("organization_id", tenantId)
      .eq("status", "active")
      .maybeSingle() as unknown as Promise<{
        data: MembershipRow | null;
        error: unknown;
      }>);

    if (memberError || !member) {
      return { id: user.id, email: user.email, member: null };
    }

    const [{ data: profile }, { data: assignment }] = await Promise.all([
      database
        .from("profiles")
        .select("id, full_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle() as unknown as Promise<{
          data: ProfileRow | null;
          error: unknown;
        }>,
      database
        .from("member_role_assignments")
        .select("role_id")
        .eq("organization_id", tenantId)
        .eq("member_id", member.id)
        .eq("is_primary", true)
        .maybeSingle() as unknown as Promise<{
          data: RoleAssignmentRow | null;
          error: unknown;
        }>,
    ]);

    let roleCode = "analyst";
    if (assignment?.role_id) {
      const { data: role } = await (database
        .from("workspace_roles")
        .select("code")
        .eq("organization_id", tenantId)
        .eq("id", assignment.role_id)
        .maybeSingle() as unknown as Promise<{
          data: WorkspaceRoleRow | null;
          error: unknown;
        }>);
      if (role?.code) roleCode = role.code;
    }

    const metadataName =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : null;

    return {
      id: user.id,
      email: user.email,
      member: {
        id: member.id,
        role: roleCode,
        organizationId: member.organization_id,
        profile: {
          id: profile?.id ?? user.id,
          fullName: profile?.full_name ?? metadataName,
          avatarUrl: profile?.avatar_url ?? null,
        },
      },
    };
  } catch {
    return null;
  }
}
