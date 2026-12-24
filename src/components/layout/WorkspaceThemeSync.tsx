"use client";

import { useEffect } from "react";
import { applyWorkspaceTheme } from "@/lib/workspace/settings";

/** Keep RivalMap in the requested light presentation while retaining workspace preferences. */
export default function WorkspaceThemeSync() {
  useEffect(() => {
    try {
      const lightTheme = "executive-light" as const;
      applyWorkspaceTheme(lightTheme, false);

      window.localStorage.setItem("rivalmap:workspace-theme", lightTheme);
      const cacheKey = "rivalmap:workspace-settings-cache";
      const cachedSettings = window.localStorage.getItem(cacheKey);
      if (cachedSettings) {
        const parsed = JSON.parse(cachedSettings);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          window.localStorage.setItem(cacheKey, JSON.stringify({ ...parsed, theme: lightTheme }));
        }
      }
    } catch {
      // A malformed browser preference must never prevent the application from loading.
    }
  }, []);

  return null;
}
