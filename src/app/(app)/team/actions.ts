"use server";

import { createHash, randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { resolveTenant } from "@/lib/tenant/resolveTenant";

type AccessLevel = "none" | "read" | "contribute" | "admin";

type WorkspaceContext = {
  database: SupabaseClient;
  userId: string;
  email: string;
  organizationId: string;
  memberId: string;
  primaryRoleId: string;
  primaryRoleCode: string;
};

type MemberRow = {
  id: string;
  user_id: string;
  status: string;
  title: string | null;
  joined_at: string | null;
};

type PillarRow = {
  id: string;
  code: string;
  name: string;
  sort_order: number;
};

type RoleRow = {
  id: string;
  code: string;
  name: string;
  hierarchy_level: number;
};

function fail(message: string): never {
  throw new Error(message);
}

async function getWorkspaceContext(): Promise<WorkspaceContext> {
  const session = await createServerSupabaseClient();
  const database = session as any;
  const { data: { user }, error: authError } = await session.auth.getUser();

  if (authError || !user || !user.email) fail("Please sign in again.");
  const tenant = await resolveTenant();
  if (!tenant) fail("Your active workspace could not be resolved.");

  const { data: membership, error: membershipError } = await database
    .from("organization_members")
    .select("id")
    .eq("organization_id", tenant.id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .maybeSingle() as unknown as {
      data: { id: string } | null;
      error: { message: string } | null;
    };

  if (membershipError || !membership) fail("You do not have active access to this workspace.");

  const { data: assignment, error: assignmentError } = await database
    .from("member_role_assignments")
    .select("role_id")
    .eq("organization_id", tenant.id)
    .eq("member_id", membership.id)
    .eq("is_primary", true)
    .maybeSingle() as unknown as {
      data: { role_id: string } | null;
      error: { message: string } | null;
    };

  if (assignmentError || !assignment) fail("Your workspace role could not be resolved.");

  const { data: role, error: roleError } = await database
    .from("workspace_roles")
    .select("id, code")
    .eq("organization_id", tenant.id)
    .eq("id", assignment.role_id)
    .maybeSingle() as unknown as {
      data: { id: string; code: string } | null;
      error: { message: string } | null;
    };

  if (roleError || !role) fail("Your workspace role could not be resolved.");

  return {
    database,
    userId: user.id,
    email: user.email.toLowerCase(),
    organizationId: tenant.id,
    memberId: membership.id,
    primaryRoleId: role.id,
    primaryRoleCode: role.code,
  };
}

export async function getTeamPageData() {
  const context = await getWorkspaceContext();
  const { database, organizationId, userId, memberId, primaryRoleId, primaryRoleCode } = context;

  const [
    membersResult,
    rolesResult,
    pillarsResult,
    templatesResult,
    assignmentRulesResult,
    invitationsResult,
  ] = await Promise.all([
    database
      .from("organization_members")
      .select("id, user_id, status, title, joined_at")
      .eq("organization_id", organizationId)
      .eq("status", "active")
      .order("joined_at", { ascending: true }),
    database
      .from("workspace_roles")
      .select("id, code, name, hierarchy_level")
      .eq("organization_id", organizationId)
      .order("hierarchy_level", { ascending: false }),
    database
      .from("pillars")
      .select("id, code, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    database
      .from("role_pillar_templates")
      .select("role_code, pillar_id, access_level"),
    database
      .from("role_delegation_rules")
      .select("target_role_id, can_invite, can_assign")
      .eq("organization_id", organizationId)
      .eq("grantor_role_id", primaryRoleId)
      .eq("can_invite", true)
      .eq("can_assign", true),
    database
      .from("workspace_invitations")
      .select("id, email, role_id, pillar_access, created_at, expires_at")
      .eq("organization_id", organizationId)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
  ]);

  if (membersResult.error) fail("Team members could not be loaded: " + membersResult.error.message);
  if (rolesResult.error) fail("Workspace roles could not be loaded: " + rolesResult.error.message);
  if (pillarsResult.error) fail("Intelligence pillars could not be loaded: " + pillarsResult.error.message);
  if (invitationsResult.error) fail("Pending invitations could not be loaded: " + invitationsResult.error.message);

  const members = (membersResult.data ?? []) as MemberRow[];
  const roles = (rolesResult.data ?? []) as RoleRow[];
  const pillars = (pillarsResult.data ?? []) as PillarRow[];
  const memberIds = members.map((member) => member.id);
  const userIds = members.map((member) => member.user_id);
  const [profilesResult, memberAssignmentsResult, memberPillarsResult] = await Promise.all([
    userIds.length
      ? database.from("profiles").select("id, email, full_name, avatar_url").in("id", userIds)
      : Promise.resolve({ data: [], error: null }),
    memberIds.length
      ? database.from("member_role_assignments").select("member_id, role_id, is_primary").eq("organization_id", organizationId).in("member_id", memberIds)
      : Promise.resolve({ data: [], error: null }),
    memberIds.length
      ? database.from("member_pillar_access").select("member_id, pillar_id, access_level").eq("organization_id", organizationId).in("member_id", memberIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (profilesResult.error) fail("Member profiles could not be loaded: " + profilesResult.error.message);
  if (memberAssignmentsResult.error) fail("Member roles could not be loaded: " + memberAssignmentsResult.error.message);
  if (memberPillarsResult.error) fail("Member pillar permissions could not be loaded: " + memberPillarsResult.error.message);

  const profiles = new Map<string, { email: string | null; full_name: string | null; avatar_url: string | null }>(
    (profilesResult.data ?? []).map((profile: { id: string; email: string | null; full_name: string | null; avatar_url: string | null }) => [
      profile.id,
      { email: profile.email, full_name: profile.full_name, avatar_url: profile.avatar_url },
    ])
  );
  const rolesById = new Map(roles.map((role) => [role.id, role]));
  const roleByMember = new Map<string, RoleRow>();
  for (const assignment of memberAssignmentsResult.data ?? []) {
    if (!assignment.is_primary) continue;
    const role = rolesById.get(assignment.role_id);
    if (role) roleByMember.set(assignment.member_id, role);
  }
  const pillarNames = new Map(pillars.map((pillar) => [pillar.id, pillar.name]));
  const pillarAccessByMember = new Map<string, Array<{ name: string; access_level: AccessLevel }>>();
  for (const access of memberPillarsResult.data ?? []) {
    const name = pillarNames.get(access.pillar_id);
    if (!name) continue;
    const current = pillarAccessByMember.get(access.member_id) ?? [];
    current.push({ name, access_level: access.access_level as AccessLevel });
    pillarAccessByMember.set(access.member_id, current);
  }

  const membersView = members.map((member) => {
    const profile = profiles.get(member.user_id);
    const role = roleByMember.get(member.id);
    return {
      id: member.id,
      userId: member.user_id,
      name: profile?.full_name || profile?.email || "Workspace member",
      email: profile?.email ?? "",
      avatarUrl: profile?.avatar_url ?? null,
      jobTitle: member.title ?? "",
      joinedAt: member.joined_at,
      roleId: role?.id ?? "",
      roleCode: role?.code ?? "analyst",
      roleName: role?.name ?? "Analyst",
      pillarAccess: pillarAccessByMember.get(member.id) ?? [],
      isCurrentUser: member.user_id === userId,
    };
  });

  const allowedRoleIds = new Set(
    (assignmentRulesResult.data ?? []).map((row: { target_role_id: string }) => row.target_role_id)
  );
  const allowedRoles = roles.filter((role) => allowedRoleIds.has(role.id) && role.code !== "ceo");
  const templateRows = templatesResult.data ?? [];
  const roleOptions = allowedRoles.map((role) => {
    const pillarDefaults: Record<string, AccessLevel> = {};
    for (const pillar of pillars) {
      const template = templateRows.find((row: { role_code: string; pillar_id: string }) =>
        row.role_code === role.code && row.pillar_id === pillar.id
      );
      pillarDefaults[pillar.code] = (template?.access_level as AccessLevel | undefined) ?? "none";
    }
    return {
      id: role.id,
      code: role.code,
      name: role.name,
      hierarchyLevel: role.hierarchy_level,
      pillarDefaults,
    };
  });

  return {
    workspaceName: (await resolveTenant())?.name ?? "Workspace",
    currentRoleCode: primaryRoleCode,
    currentMemberId: memberId,
    members: membersView,
    pillars: pillars.map((pillar) => ({ id: pillar.id, code: pillar.code, name: pillar.name })),
    roleOptions,
    invitations: (invitationsResult.data ?? []).map((invite: {
      id: string; email: string; role_id: string; pillar_access: Record<string, AccessLevel>;
      created_at: string; expires_at: string;
    }) => {
      const role = rolesById.get(invite.role_id);
      return {
        id: invite.id,
        email: invite.email,
        roleName: role?.name ?? "Workspace role",
        createdAt: invite.created_at,
        expiresAt: invite.expires_at,
      };
    }),
  };
}

export async function createWorkspaceInvitation(input: {
  email: string;
  roleId: string;
  pillarAccess: Record<string, AccessLevel>;
}) {
  const context = await getWorkspaceContext();
  const { database, organizationId, userId, primaryRoleId } = context;
  const email = input.email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Enter a valid work email.");
  if (!input.roleId) fail("Choose a workspace role.");

  const { data: role, error: roleError } = await database
    .from("workspace_roles")
    .select("id, code, name")
    .eq("organization_id", organizationId)
    .eq("id", input.roleId)
    .maybeSingle() as unknown as {
      data: { id: string; code: string; name: string } | null;
      error: { message: string } | null;
    };

  if (roleError || !role) fail("That role is not available in this workspace.");
  if (role.code === "ceo") fail("The CEO role cannot be delegated.");

  const { data: delegationRule, error: ruleError } = await database
    .from("role_delegation_rules")
    .select("target_role_id")
    .eq("organization_id", organizationId)
    .eq("grantor_role_id", primaryRoleId)
    .eq("target_role_id", role.id)
    .eq("can_invite", true)
    .eq("can_assign", true)
    .maybeSingle() as unknown as {
      data: { target_role_id: string } | null;
      error: { message: string } | null;
    };

  if (ruleError || !delegationRule) fail("Your current role is not allowed to assign this workspace role.");

  const { data: existingMembers, error: membersError } = await database
    .from("organization_members")
    .select("id, user_id")
    .eq("organization_id", organizationId)
    .eq("status", "active");

  if (membersError) fail("Existing team members could not be checked.");
  const userIds = (existingMembers ?? []).map((member: { user_id: string }) => member.user_id);
  if (userIds.length) {
    const { data: profiles, error: profilesError } = await database
      .from("profiles")
      .select("id, email")
      .in("id", userIds);
    if (profilesError) fail("Existing team member emails could not be checked.");
    if ((profiles ?? []).some((profile: { email: string | null }) =>
      profile.email?.toLowerCase() === email
    )) {
      fail("This person is already an active member of the workspace.");
    }
  }

  const { data: previousInvites, error: previousError } = await database
    .from("workspace_invitations")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("email", email)
    .eq("status", "pending");

  if (previousError) fail("Existing invitations could not be checked.");
  if (previousInvites?.length) {
    const { error: revokeError } = await database
      .from("workspace_invitations")
      .update({ status: "revoked" })
      .eq("organization_id", organizationId)
      .eq("email", email)
      .eq("status", "pending");
    if (revokeError) fail("The previous invitation could not be replaced.");
  }

  const { data: allowedPillars, error: pillarError } = await database
    .from("pillars")
    .select("code")
    .eq("is_active", true);

  if (pillarError) fail("Pillar permissions could not be validated.");
  const validCodes = new Set((allowedPillars ?? []).map((pillar: { code: string }) => pillar.code));
  const safePillarAccess: Record<string, AccessLevel> = {};
  for (const [code, access] of Object.entries(input.pillarAccess ?? {})) {
    if (!validCodes.has(code)) continue;
    if (!["none", "read", "contribute", "admin"].includes(access)) continue;
    safePillarAccess[code] = access;
  }

  const inviteToken = String(randomInt(10_000_000, 100_000_000));
  const tokenHash = createHash("sha256").update(inviteToken, "utf8").digest("hex");
  const { data: invite, error: insertError } = await database
    .from("workspace_invitations")
    .insert({
      organization_id: organizationId,
      email,
      role_id: role.id,
      token_hash: tokenHash,
      invited_by: userId,
      pillar_access: safePillarAccess,
    })
    .select("id, expires_at")
    .single() as unknown as {
      data: { id: string; expires_at: string } | null;
      error: { message: string } | null;
    };

  if (insertError || !invite) fail(insertError?.message ?? "The invitation could not be created.");

  // The raw code exists only in this response and the inviter's current screen.
  return {
    id: invite.id,
    email,
    roleName: role.name,
    token: inviteToken,
    expiresAt: invite.expires_at,
  };
}

export async function cancelWorkspaceInvitation(invitationId: string) {
  if (!invitationId) fail("Choose an invitation to revoke.");
  const { database, organizationId } = await getWorkspaceContext();

  const { error } = await database
    .from("workspace_invitations")
    .update({ status: "revoked" })
    .eq("organization_id", organizationId)
    .eq("id", invitationId)
    .eq("status", "pending");

  if (error) fail("The invitation could not be revoked: " + error.message);
  return { success: true };
}

export async function updateWorkspaceMemberRole(memberId: string, roleId: string) {
  if (!memberId || !roleId) fail("Choose a member and a role.");
  const context = await getWorkspaceContext();
  const { database, organizationId, memberId: actorMemberId } = context;

  if (memberId === actorMemberId) fail("You cannot change your own primary role.");

  const { data, error } = await database.rpc("assign_workspace_member_role", {
    p_organization_id: organizationId,
    p_member_id: memberId,
    p_role_id: roleId,
  }) as unknown as {
    data: { status?: string; role_code?: string; role_name?: string } | null;
    error: { message: string } | null;
  };

  if (error) fail(error.message || "The workspace role could not be delegated.");
  if (!data || !["updated", "unchanged"].includes(data.status ?? "")) {
    fail("The workspace role could not be delegated.");
  }

  return {
    success: true,
    status: data.status,
    roleCode: data.role_code ?? "",
    roleName: data.role_name ?? "",
  };
}

export async function getDelegationTargets() {
  const context = await getWorkspaceContext();
  const { database, organizationId, userId } = context;

  const [
    membersResult,
    invitationsResult,
    rolesResult,
  ] = await Promise.all([
    database
      .from("organization_members")
      .select("id, user_id, title")
      .eq("organization_id", organizationId)
      .eq("status", "active")
      .neq("user_id", userId)
      .order("joined_at", { ascending: true }),
    database
      .from("workspace_invitations")
      .select("id, email, role_id, expires_at")
      .eq("organization_id", organizationId)
      .eq("status", "pending")
      .order("created_at", { ascending: true }),
    database
      .from("workspace_roles")
      .select("id, name, code")
      .eq("organization_id", organizationId),
  ]);

  if (membersResult.error) fail("Active teammates could not be loaded.");
  if (invitationsResult.error) fail("Pending invitations could not be loaded.");
  if (rolesResult.error) fail("Workspace roles could not be loaded.");

  const memberRows = (membersResult.data ?? []) as Array<{ id: string; user_id: string; title: string | null }>;
  const roleById = new Map((rolesResult.data ?? []).map((role: { id: string; name: string; code: string }) => [role.id, role]));
  const activeTargets: Array<{
    id: string; userId: string; name: string; email: string; title: string;
    roleName: string; roleCode: string; avatarUrl: string | null; status: "active";
  }> = [];

  if (memberRows.length) {
    const [profilesResult, assignmentsResult] = await Promise.all([
      database.from("profiles").select("id, email, full_name, avatar_url").in("id", memberRows.map((member) => member.user_id)),
      database.from("member_role_assignments")
        .select("member_id, role_id, is_primary")
        .eq("organization_id", organizationId)
        .in("member_id", memberRows.map((member) => member.id)),
    ]);

    if (profilesResult.error || assignmentsResult.error) {
      fail("Teammate details could not be loaded.");
    }

    const profileById = new Map((profilesResult.data ?? []).map((profile: {
      id: string; email: string | null; full_name: string | null; avatar_url: string | null;
    }) => [profile.id, profile]));
    const roleByMember = new Map<string, { name: string; code: string }>();
    for (const assignment of assignmentsResult.data ?? []) {
      if (!assignment.is_primary) continue;
      const role = roleById.get(assignment.role_id);
      if (role) roleByMember.set(assignment.member_id, role);
    }

    for (const member of memberRows) {
      const profile = profileById.get(member.user_id);
      const role = roleByMember.get(member.id);
      const name = profile?.full_name || profile?.email || "Workspace member";
      activeTargets.push({
        id: member.id,
        userId: member.user_id,
        name,
        email: profile?.email ?? "",
        title: member.title ?? "",
        roleName: role?.name ?? "Analyst",
        roleCode: role?.code ?? "analyst",
        avatarUrl: profile?.avatar_url ?? null,
        status: "active",
      });
    }
  }

  const pendingTargets = (invitationsResult.data ?? []).map((invite: {
    id: string; email: string; role_id: string; expires_at: string;
  }) => {
    const role = roleById.get(invite.role_id);
    return {
      id: "pending:" + invite.id,
      userId: "",
      name: invite.email,
      email: invite.email,
      title: "Invitation pending · joins after setup",
      roleName: role?.name ?? "Workspace role",
      roleCode: role?.code ?? "analyst",
      avatarUrl: null,
      status: "pending" as const,
      expiresAt: invite.expires_at,
    };
  });

  // Pending invitations are visible for awareness but cannot be assigned work
  // until the invitee authenticates and completes their one-time onboarding.
  return [...activeTargets, ...pendingTargets];
}

export async function createDelegatedTask(input: {
  assigneeMemberId: string;
  title: string;
  description?: string;
  priority: "low" | "normal" | "high" | "critical";
  dueDate?: string;
  competitorId?: string | null;
  competitorName?: string | null;
  sectionType: string;
  sourceLabel: string;
  intelligenceId?: string | null;
  labels?: string[];
}): Promise<{ ok: true; taskId: string } | { ok: false; error: string }> {
  try {
    const context = await getWorkspaceContext();
    const { database, organizationId } = context;

    if (!input.assigneeMemberId) return { ok: false, error: "Choose an active teammate to receive this task." };
    if (input.title.trim().length < 3) return { ok: false, error: "Add a task title containing at least 3 characters." };
    if (input.title.trim().length > 180) return { ok: false, error: "Task titles can be up to 180 characters." };
    if (!["low", "normal", "high", "critical"].includes(input.priority)) {
      return { ok: false, error: "Choose a valid task priority." };
    }

    const dueAt = input.dueDate ? new Date(input.dueDate + "T23:59:00").toISOString() : null;

    // Seed fallback competitor pages pass URL slugs, while task metadata stores
    // competitor UUIDs. Resolve slugs within this authenticated workspace.
    let resolvedCompetitorId: string | null = null;
    const suppliedCompetitorId = input.competitorId?.trim() ?? "";
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (suppliedCompetitorId && uuidPattern.test(suppliedCompetitorId)) {
      const { data: competitorRow, error: competitorError } = await database
        .from("competitors")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("id", suppliedCompetitorId)
        .maybeSingle();

      if (competitorError) {
        console.error("[Delegation] Competitor UUID lookup failed:", competitorError.message);
        return { ok: false, error: "We couldn't verify this competitor in your workspace. Refresh the competitor page and try again." };
      }
      if (!competitorRow?.id) {
        return { ok: false, error: "This competitor is not available in the active workspace. Refresh the page and try again." };
      }
      resolvedCompetitorId = competitorRow.id;
    } else if (suppliedCompetitorId) {
      const { data: competitorRow, error: competitorError } = await database
        .from("competitors")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("slug", suppliedCompetitorId)
        .maybeSingle();

      if (competitorError) {
        console.error("[Delegation] Competitor slug lookup failed:", competitorError.message);
        return { ok: false, error: "We couldn't match this competitor to your workspace. Refresh the page and try again." };
      }
      if (!competitorRow?.id) {
        return { ok: false, error: "Competitor " + (input.competitorName || suppliedCompetitorId) + " is not registered in this workspace, so it cannot be attached to a delegated task." };
      }
      resolvedCompetitorId = competitorRow.id;
    }

    const { data, error } = await database.rpc("create_delegated_task", {
      p_organization_id: organizationId,
      p_assigned_to_member_id: input.assigneeMemberId,
      p_title: input.title.trim(),
      p_description: input.description?.trim() || null,
      p_priority: input.priority,
      p_due_at: dueAt,
      p_competitor_id: resolvedCompetitorId,
      p_competitor_name: input.competitorName?.trim() || null,
      p_section_type: input.sectionType,
      p_source_label: input.sourceLabel,
      p_intelligence_item_id: input.intelligenceId || null,
      p_labels: input.labels ?? [],
    }) as unknown as {
      data: string | null;
      error: { message: string; code?: string } | null;
    };

    if (error || !data) {
      console.error("[Delegation] create_delegated_task RPC failed:", {
        code: error?.code,
        message: error?.message,
        organizationId,
        assigneeMemberId: input.assigneeMemberId,
        competitorId: resolvedCompetitorId,
      });
      return {
        ok: false,
        error: error?.message || "The task could not be saved. Check your workspace permissions and try again.",
      };
    }

    return { ok: true, taskId: data };
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Unexpected server error.";
    console.error("[Delegation] Task submission failed:", message);
    return { ok: false, error: message };
  }
}
