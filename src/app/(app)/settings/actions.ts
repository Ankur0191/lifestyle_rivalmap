"use server";

import { createServerSupabaseClient, SUPABASE_CONFIGURED } from "@/lib/supabase/server";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import {
  DEFAULT_WORKSPACE_SETTINGS,
  normalizeWorkspaceSettings,
  type WorkspaceSettings,
} from "@/lib/workspace/settings";
import type { SupabaseClient } from "@supabase/supabase-js";

type WorkspaceContext = {
  organizationId: string;
  organizationName: string;
  userId: string;
  role: string;
};

async function getWorkspaceContext(): Promise<WorkspaceContext> {
  const tenant = await resolveTenant();
  if (!tenant) throw new Error("The active workspace could not be resolved.");

  const sessionClient = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user) throw new Error("Please sign in to manage workspace settings.");

  // This cast updates compile-time metadata only. All queries keep the
  // current user's cookie session and are enforced by PostgreSQL RLS.
  const database = sessionClient as unknown as SupabaseClient;
  const { data: membership, error: membershipError } = await (database
    .from("organization_members")
    .select("id")
    .eq("organization_id", tenant.id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle() as unknown as Promise<{
      data: { id: string } | null;
      error: unknown;
    }>);

  if (membershipError) throw new Error("Could not verify workspace membership.");
  if (!membership) throw new Error("You do not have access to this workspace.");

  const { data: assignment, error: assignmentError } = await (database
    .from("member_role_assignments")
    .select("role_id")
    .eq("organization_id", tenant.id)
    .eq("member_id", membership.id)
    .eq("is_primary", true)
    .maybeSingle() as unknown as Promise<{
      data: { role_id: string } | null;
      error: unknown;
    }>);

  if (assignmentError) throw new Error("Could not resolve your workspace role.");

  let role = "analyst";
  if (assignment?.role_id) {
    const { data: roleRow } = await (database
      .from("workspace_roles")
      .select("code")
      .eq("organization_id", tenant.id)
      .eq("id", assignment.role_id)
      .maybeSingle() as unknown as Promise<{
        data: { code: string } | null;
        error: unknown;
      }>);
    if (roleRow?.code) role = roleRow.code;
  }

  return {
    organizationId: tenant.id,
    organizationName: tenant.name,
    userId: user.id,
    role,
  };
}

function settingsFromRow(row: Record<string, unknown> | null): WorkspaceSettings {
  if (!row) return DEFAULT_WORKSPACE_SETTINGS;
  return normalizeWorkspaceSettings({
    theme: row.theme,
    serviceLines: row.service_lines,
    geographies: row.geographies,
    prioritySettings: row.priority_settings,
    notifications: row.notification_settings,
  });
}

function asPreferences(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

/**
 * The database resolves workspace baseline → primary role defaults →
 * member-specific overrides, using the authenticated user's RLS context.
 */
export async function getMyWorkspacePreferences() {
  if (!SUPABASE_CONFIGURED) {
    return { preferences: null, persistence: "local" as const };
  }

  const workspace = await getWorkspaceContext();
  const sessionClient = await createServerSupabaseClient();
  const database = sessionClient as unknown as SupabaseClient;
  const { data, error } = await (database.rpc(
    "get_my_workspace_preferences",
    { p_organization_id: workspace.organizationId }
  ) as unknown as Promise<{ data: unknown; error: { message: string } | null }>);

  if (error) throw new Error("Your role preferences could not be loaded.");
  return {
    preferences: asPreferences(data),
    persistence: "workspace" as const,
  };
}

export async function getWorkspaceSettings() {
  if (!SUPABASE_CONFIGURED) {
    return {
      settings: DEFAULT_WORKSPACE_SETTINGS,
      workspaceName: "Local preview",
      canManage: true,
      persistence: "local" as const,
    };
  }

  const workspace = await getWorkspaceContext();
  const sessionClient = await createServerSupabaseClient();
  const database = sessionClient as unknown as SupabaseClient;
  const { data, error } = await (database
    .from("workspace_settings")
    .select("*")
    .eq("organization_id", workspace.organizationId)
    .maybeSingle() as unknown as Promise<{
      data: Record<string, unknown> | null;
      error: { message: string } | null;
    }>);

  if (error) throw new Error("Workspace settings could not be loaded.");

  return {
    settings: settingsFromRow(data ?? null),
    workspaceName: workspace.organizationName,
    // The DB permission templates currently grant workspace-wide management
    // to CEO. Row-level security remains the final authority on every write.
    canManage: workspace.role === "ceo",
    persistence: "workspace" as const,
  };
}

export async function saveWorkspaceSettings(input: unknown) {
  const settings = normalizeWorkspaceSettings(input);

  if (!SUPABASE_CONFIGURED) {
    return { settings, persistence: "local" as const };
  }

  const workspace = await getWorkspaceContext();
  if (workspace.role !== "ceo") {
    throw new Error("Only the workspace CEO can change workspace-wide settings.");
  }

  const sessionClient = await createServerSupabaseClient();
  const database = sessionClient as unknown as SupabaseClient;
  const { data, error } = await (database
    .from("workspace_settings")
    .update({
      theme: settings.theme,
      service_lines: settings.serviceLines,
      geographies: settings.geographies,
      priority_settings: settings.prioritySettings,
      notification_settings: settings.notifications,
      updated_by: workspace.userId,
      updated_at: new Date().toISOString(),
    })
    .eq("organization_id", workspace.organizationId)
    .select("organization_id")
    .maybeSingle() as unknown as Promise<{
      data: { organization_id: string } | null;
      error: { message: string } | null;
    }>);

  if (error) throw new Error("Workspace settings could not be saved.");
  if (!data) {
    throw new Error("The database did not authorize this workspace settings change.");
  }

  return { settings, persistence: "workspace" as const };
}
