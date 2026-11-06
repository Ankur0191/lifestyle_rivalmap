"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const GENDERS = new Set(["woman", "man", "non_binary", "prefer_not_to_say"]);
const THEMES = new Set(["ocean", "sage", "coral", "violet"]);

export async function completeInvitedMemberOnboarding(input: {
  organizationId: string;
  fullName: string;
  jobTitle: string;
  gender: string;
  theme: string;
}) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.organizationId)) {
    throw new Error("The invitation workspace could not be identified.");
  }
  if (input.fullName.trim().length < 2 || input.fullName.trim().length > 120) {
    throw new Error("Enter your full name (2–120 characters).");
  }
  if (input.jobTitle.trim().length < 2 || input.jobTitle.trim().length > 120) {
    throw new Error("Enter your job title (2–120 characters).");
  }
  if (!GENDERS.has(input.gender)) throw new Error("Choose a gender option.");
  if (!THEMES.has(input.theme)) throw new Error("Choose a workspace theme.");

  const session = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await session.auth.getUser();
  if (authError || !user) throw new Error("Please sign in again to finish onboarding.");

  const database = session as unknown as SupabaseClient;
  const { data, error } = await database.rpc("complete_workspace_onboarding", {
    p_organization_id: input.organizationId,
    p_full_name: input.fullName.trim(),
    p_job_title: input.jobTitle.trim(),
    p_gender: input.gender,
    p_theme: input.theme,
  }) as unknown as {
    data: { status?: string; organization_id?: string } | null;
    error: { message: string } | null;
  };

  if (error || data?.status !== "completed") {
    throw new Error(error?.message ?? "Your profile could not be saved. Please retry.");
  }

  revalidatePath("/", "layout");
  revalidatePath("/onboarding/profile");
  return { success: true, organizationId: input.organizationId, theme: input.theme };
}
