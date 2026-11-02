"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ASPIRE_WORKSPACE_ID = "a16128cf-ec00-41b6-a3cb-d6c1600ea356";
const TOKEN_PATTERN = /^[a-f0-9]{64}$/i;
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

type ActionResult =
  | { success: true; workspaceId: string; notice?: string }
  | { success: false; error: string };

type UntypedSupabaseClient = {
  rpc: (
    name: string,
    args: Record<string, string>
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
  from: (table: string) => any;
};

async function getAuthenticatedClient() {
  const client = await createServerSupabaseClient();
  const { data: { user }, error } = await client.auth.getUser();

  if (error || !user) {
    throw new Error("Please sign in again before continuing.");
  }

  return {
    client,
    database: client as unknown as UntypedSupabaseClient,
    user,
  };
}

/**
 * Claims the pre-provisioned Aspire workspace for the authenticated CEO.
 * The secret is sent only to the authenticated RPC and is never persisted,
 * logged, or placed in a URL by this action.
 */
export async function claimAspireWorkspace(claimToken: string): Promise<ActionResult> {
  if (typeof claimToken !== "string" || !TOKEN_PATTERN.test(claimToken.trim())) {
    return {
      success: false,
      error: "Enter the 64-character workspace claim code supplied by your platform administrator.",
    };
  }

  try {
    const { database } = await getAuthenticatedClient();
    const { data, error } = await database.rpc("claim_provisioned_workspace", {
      p_organization_id: ASPIRE_WORKSPACE_ID,
      p_claim_token: claimToken.trim(),
    });

    if (error || data !== ASPIRE_WORKSPACE_ID) {
      // Do not return database internals or log a one-time credential.
      return {
        success: false,
        error: "The Aspire claim code could not be verified. Check the code or ask the platform administrator to issue a new one.",
      };
    }

    revalidatePath("/", "layout");
    revalidatePath("/onboarding/claim");
    return { success: true, workspaceId: ASPIRE_WORKSPACE_ID };
  } catch (cause) {
    return {
      success: false,
      error: cause instanceof Error
        ? cause.message
        : "Workspace claiming could not be completed. Please try again.",
    };
  }
}

/**
 * Creates a new independent lifestyle-concierge workspace. The database
 * function assigns the authenticated creator as CEO, seeds the 11 roles,
 * role preferences, pillar permissions and workspace settings in one
 * transaction. Organization industry/timezone use the DB defaults:
 * lifestyle_concierge / Asia-Kolkata.
 */
export async function createLifestyleWorkspace(
  workspaceName: string,
  workspaceSlug: string
): Promise<ActionResult> {
  const name = typeof workspaceName === "string" ? workspaceName.trim() : "";
  const slug = typeof workspaceSlug === "string" ? workspaceSlug.trim().toLowerCase() : "";

  if (name.length < 2 || name.length > 120) {
    return { success: false, error: "Company name must be between 2 and 120 characters." };
  }
  if (slug.length < 2 || slug.length > 80 || !SLUG_PATTERN.test(slug)) {
    return {
      success: false,
      error: "Workspace URL must use lowercase letters and numbers separated by single hyphens.",
    };
  }

  try {
    const { client, database, user } = await getAuthenticatedClient();
    const { data, error } = await database.rpc("create_workspace_for_current_user", {
      p_name: name,
      p_slug: slug,
    });

    if (error || typeof data !== "string") {
      const duplicate = error?.message.toLowerCase().includes("duplicate") ||
        error?.message.toLowerCase().includes("unique");
      return {
        success: false,
        error: duplicate
          ? "That workspace URL is already in use. Choose a different one."
          : "The workspace could not be created. Check the company name and URL, then try again.",
      };
    }

    const { error: preferenceError } = await client
      .from("user_preferences")
      .upsert({
        user_id: user.id,
        default_organization_id: data,
      }, { onConflict: "user_id" });

    revalidatePath("/", "layout");
    revalidatePath("/onboarding/claim");

    return preferenceError
      ? {
          success: true,
          workspaceId: data,
          notice: "Your workspace was created. Select it from the workspace list to make it your active workspace.",
        }
      : { success: true, workspaceId: data };
  } catch (cause) {
    return {
      success: false,
      error: cause instanceof Error
        ? cause.message
        : "The workspace could not be created. Please try again.",
    };
  }
}

/** Selects one of the authenticated user's existing active workspaces. */
export async function selectWorkspace(organizationId: string): Promise<ActionResult> {
  if (
    typeof organizationId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)
  ) {
    return { success: false, error: "Choose a valid workspace." };
  }

  try {
    const { client, user } = await getAuthenticatedClient();
    const { data: membership, error: membershipError } = await (client as any)
      .from("organization_members")
      .select("id")
      .eq("organization_id", organizationId)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (membershipError || !membership) {
      return { success: false, error: "You do not have active access to that workspace." };
    }

    const { error } = await (client as any)
      .from("user_preferences")
      .upsert({
        user_id: user.id,
        default_organization_id: organizationId,
      }, { onConflict: "user_id" });

    if (error) {
      return { success: false, error: "The active workspace could not be changed. Please try again." };
    }

    revalidatePath("/", "layout");
    return { success: true, workspaceId: organizationId };
  } catch (cause) {
    return {
      success: false,
      error: cause instanceof Error
        ? cause.message
        : "The active workspace could not be changed.",
    };
  }
}
