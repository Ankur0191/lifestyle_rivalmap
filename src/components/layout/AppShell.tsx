"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ResearchProvider } from "./Research";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import type { ServerUser } from "@/lib/auth/types";
import { NotificationProvider } from "@/components/notifications/NotificationCenter";
import WorkspaceThemeSync from "./WorkspaceThemeSync";
import NavigationDiagnostics from "./NavigationDiagnostics";
import { useOrgContext } from "@/lib/context/OrgContext";
import { FinancialCurrencyProvider } from "@/lib/financial-currency/FinancialCurrencyContext";
import ExecutiveCopilot from "@/components/intel/ExecutiveCopilot";

interface AppShellProps {
  children: React.ReactNode;
  serverUser: ServerUser | null;
}

export default function AppShell({ children, serverUser }: AppShellProps) {
  const router = useRouter();
  // Only an explicit user action opens the sidebar, at every viewport size.
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [mounted, setMounted] = useState(false);
  const { organizationId } = useOrgContext();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // The authenticated app owns scrolling inside <main>; prevent a second
  // scrollbar on the document itself. The class is removed on route exit.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("rivalmap-app-shell");
    return () => root.classList.remove("rivalmap-app-shell");
  }, []);


  // Sync workspace logos in small authenticated batches.
  useEffect(() => {
    if (!organizationId) return;
    const storageKey = `rivalmap:company-logos:v2:${organizationId}`;
    try {
      const [rawTimestamp, rawRetryMs] = (window.localStorage.getItem(storageKey) ?? "").split(":");
      const marker = Number(rawTimestamp ?? "0");
      const retryMs = Number(rawRetryMs ?? 24 * 60 * 60 * 1000);
      if (marker > 0 && Date.now() - marker < retryMs) return;
    } catch { /* Optional browser storage. */ }
    let cancelled = false;
    const syncLogos = async () => {
      let offset = 0;
      let totalFailures = 0;
      for (let batch = 0; batch < 50 && !cancelled; batch += 1) {
        try {
          const response = await fetch("/api/company-logo/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ organizationId, offset, limit: 4 }),
          });
          if (!response.ok) break;
          const result = await response.json() as { nextOffset?: number; done?: boolean; failures?: number };
          totalFailures += Number(result.failures ?? 0);
          if (result.done) {
            const retryMs = totalFailures > 0 ? 6 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
            try { window.localStorage.setItem(storageKey, Date.now() + ":" + retryMs); } catch { /* Optional browser storage. */ }
            break;
          }
          if (typeof result.nextOffset !== "number" || result.nextOffset <= offset) break;
          offset = result.nextOffset;
        } catch { break; }
      }
    };
    void syncLogos();
    return () => { cancelled = true; };
  }, [organizationId]);

  return (
    <FinancialCurrencyProvider>
    <NotificationProvider>
    <ResearchProvider key={organizationId + ":" + serverUser?.id}>
      <WorkspaceThemeSync />
      <NavigationDiagnostics />
      <div className="flex h-dvh min-h-0 w-full overflow-hidden bg-[var(--color-background)]">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          mounted={mounted}
        />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <Topbar toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)} serverUser={serverUser} />
          <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[var(--background)]">
            {children}
          </main>
        </div>
      </div>
      <ExecutiveCopilot
        hideLauncher
        userName={serverUser?.member?.profile.fullName ?? serverUser?.email ?? null}
        intelligence={[]}
        recentSignals={[]}
        themeCounts={[]}
        competitorRows={[]}
        geographyCounts={[]}
        onSelectCompetitor={() => router.push("/competitors")}
        onOpenExplorer={() => router.push("/")}
      />
    </ResearchProvider>
    </NotificationProvider>
    </FinancialCurrencyProvider>
  );
}
