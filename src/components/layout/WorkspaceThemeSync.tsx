"use client";

import { useEffect } from "react";
import { getWorkspaceSettings } from "@/app/(app)/settings/actions";
import { applyWorkspaceTheme, isWorkspaceTheme } from "@/lib/workspace/settings";

export default function WorkspaceThemeSync() {
  useEffect(() => {
    let active = true;
    try {
      const cachedTheme = window.localStorage.getItem("rivalmap:workspace-theme");
      if (isWorkspaceTheme(cachedTheme)) applyWorkspaceTheme(cachedTheme, false);
    } catch {
      // Ignore unavailable browser storage.
    }

    void getWorkspaceSettings()
      .then(({ settings }) => {
        if (active) applyWorkspaceTheme(settings.theme);
      })
      .catch(() => {
        // The global light default remains active if workspace preferences cannot load.
      });

    return () => { active = false; };
  }, []);

  return null;
}
