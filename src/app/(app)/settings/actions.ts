"use server";

import { createServerSupabaseClient, createServiceRoleClient, SUPABASE_CONFIGURED } from "@/lib/supabase/server";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import {
  DEFAULT_WORKSPACE_SETTINGS,
  normalizeWorkspaceSettings,
  type WorkspaceSettings,
} from "@/lib/workspace/settings";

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

  const { data: membership, error: membershipError } = await sessionClient
    .from("organization_members")
    .select("role")
    .eq("organization_id", tenant.id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membershipError) throw new Error("Could not verify workspace membership.");
  if (!membership) throw new Error("You do not have access to this workspace.");

  return {
    organizationId: tenant.id,
    organizationName: tenant.name,
    userId: user.id,
    role: membership.role,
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

export async function getWorkspaceSettings() {
  if (!SUPABASE_CONFIGURED || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      settings: DEFAULT_WORKSPACE_SETTINGS,
      workspaceName: "Local preview",
      canManage: true,
      persistence: "local" as const,
    };
  }

  const workspace = await getWorkspaceContext();
  const supabase = await createServiceRoleClient();
  const { data, error } = await supabase
    .from("workspace_settings")
    .select("*")
    .eq("organization_id", workspace.organizationId)
    .maybeSingle();

  if (error) {
    const settingsStorageMissing =
      error.code === "42P01" ||
      error.code === "PGRST205" ||
      error.message.toLowerCase().includes("workspace_settings");
    if (!settingsStorageMissing) throw new Error(error.message);
    return {
      settings: DEFAULT_WORKSPACE_SETTINGS,
      workspaceName: workspace.organizationName,
      canManage: workspace.role === "owner" || workspace.role === "admin",
      persistence: "local" as const,
    };
  }

  return {
    settings: settingsFromRow((data ?? null) as Record<string, unknown> | null),
    workspaceName: workspace.organizationName,
    canManage: workspace.role === "owner" || workspace.role === "admin",
    persistence: "workspace" as const,
  };
}

export async function saveWorkspaceSettings(input: unknown) {
  const settings = normalizeWorkspaceSettings(input);

  if (!SUPABASE_CONFIGURED || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { settings, persistence: "local" as const };
  }

  const workspace = await getWorkspaceContext();
  if (workspace.role !== "owner" && workspace.role !== "admin") {
    throw new Error("Only workspace owners and admins can change workspace settings.");
  }

  const supabase = await createServiceRoleClient();
  const { error } = await supabase
    .from("workspace_settings")
    .upsert({
      organization_id: workspace.organizationId,
      theme: settings.theme,
      service_lines: settings.serviceLines,
      geographies: settings.geographies,
      priority_settings: settings.prioritySettings,
      notification_settings: settings.notifications,
      updated_by: workspace.userId,
      updated_at: new Date().toISOString(),
    }, { onConflict: "organization_id" });

  if (error) {
    const settingsStorageMissing =
      error.code === "42P01" ||
      error.code === "PGRST205" ||
      error.message.toLowerCase().includes("workspace_settings");
    if (settingsStorageMissing) return { settings, persistence: "local" as const };
    throw new Error(error.message);
  }
  return { settings, persistence: "workspace" as const };
}
