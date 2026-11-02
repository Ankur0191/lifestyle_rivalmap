"use client";

import { useEffect } from "react";
import { getMyWorkspacePreferences } from "@/app/(app)/settings/actions";
import { useOrgContext } from "@/lib/context/OrgContext";
import { SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import {
  applyWorkspaceTheme,
  isWorkspaceTheme,
  normalizeWorkspaceSettings,
} from "@/lib/workspace/settings";

/**
 * Applies effective preferences for the signed-in member. In database mode
 * the RPC applies workspace, role and personal preference precedence. Local
 * browser caching is only used when running the app in preview mode.
 */
export default function WorkspaceThemeSync() {
  const { organizationId } = useOrgContext();

  useEffect(() => {
    let active = true;

    if (SUPABASE_CONFIGURED) {
      if (!organizationId) return () => { active = false; };

      void getMyWorkspacePreferences()
        .then(({ preferences }) => {
          if (!active) return;
          const theme = preferences?.theme;
          if (isWorkspaceTheme(theme)) applyWorkspaceTheme(theme, false);
        })
        .catch(() => {
          // Keep the neutral light default if authenticated preferences fail.
          // Never apply a different user's cached theme in database mode.
        });

      return () => { active = false; };
    }

    try {
      const cachedTheme = window.localStorage.getItem("rivalmap:workspace-theme");
      if (isWorkspaceTheme(cachedTheme)) applyWorkspaceTheme(cachedTheme, false);

      const cachedSettings = window.localStorage.getItem("rivalmap:workspace-settings-cache");
      if (cachedSettings) {
        const theme = normalizeWorkspaceSettings(JSON.parse(cachedSettings)).theme;
        applyWorkspaceTheme(theme, false);
      }
    } catch {
      // Ignore malformed or unavailable local preview storage.
    }

    return () => { active = false; };
  }, [organizationId]);

  return null;
}
