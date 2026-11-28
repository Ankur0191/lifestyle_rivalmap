"use client";

import { useEffect } from "react";
import { applyWorkspaceTheme, isWorkspaceTheme, normalizeWorkspaceSettings } from "@/lib/workspace/settings";

/** Restores the locally selected presentation theme before the workspace renders. */
export default function WorkspaceThemeSync() {
  useEffect(() => {
    try {
      const cachedSettings = window.localStorage.getItem("rivalmap:workspace-settings-cache");
      if (cachedSettings) {
        const settings = normalizeWorkspaceSettings(JSON.parse(cachedSettings));
        applyWorkspaceTheme(settings.theme, false);
        return;
      }

      const cachedTheme = window.localStorage.getItem("rivalmap:workspace-theme");
      if (isWorkspaceTheme(cachedTheme)) applyWorkspaceTheme(cachedTheme, false);
    } catch {
      // A malformed browser preference must never prevent the application from loading.
    }
  }, []);

  return null;
}
