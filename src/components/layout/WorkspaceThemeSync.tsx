"use client";

import { useEffect } from "react";
import { getWorkspaceSettings } from "@/app/(app)/settings/actions";
import {
  applyWorkspaceTheme,
  isWorkspaceTheme,
  normalizeWorkspaceSettings,
} from "@/lib/workspace/settings";

export default function WorkspaceThemeSync() {
  useEffect(() => {
    let active = true;
    let cachedTheme: string | null = null;
    try {
      cachedTheme = window.localStorage.getItem("rivalmap:workspace-theme");
      if (isWorkspaceTheme(cachedTheme)) applyWorkspaceTheme(cachedTheme, false);
    } catch {
      // Ignore unavailable browser storage.
    }

    void getWorkspaceSettings()
      .then(({ settings, persistence }) => {
        if (!active) return;
        let theme = settings.theme;
        if (persistence === "local") {
          try {
            const cachedSettings = window.localStorage.getItem("rivalmap:workspace-settings-cache");
            if (cachedSettings) {
              theme = normalizeWorkspaceSettings(JSON.parse(cachedSettings)).theme;
            } else if (isWorkspaceTheme(cachedTheme)) {
              theme = cachedTheme;
            }
          } catch {
            if (isWorkspaceTheme(cachedTheme)) theme = cachedTheme;
          }
        }
        applyWorkspaceTheme(theme);
      })
      .catch(() => {
        // The global light default remains active if workspace preferences cannot load.
      });

    return () => { active = false; };
  }, []);

  return null;
}
