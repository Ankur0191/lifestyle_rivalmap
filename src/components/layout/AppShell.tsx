"use client";

import { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import type { ServerUser } from "@/lib/auth/types";
import { NotificationProvider } from "@/components/notifications/NotificationCenter";
import WorkspaceThemeSync from "./WorkspaceThemeSync";
import NavigationDiagnostics from "./NavigationDiagnostics";

interface AppShellProps {
  children: React.ReactNode;
  serverUser: ServerUser | null;
}

export default function AppShell({ children, serverUser }: AppShellProps) {
  // Start collapsed on all screen sizes. Users can expand it with the
  // topbar toggle; do not auto-open it after hydration on desktop.
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <NotificationProvider>
      <WorkspaceThemeSync />
      <NavigationDiagnostics />
      <div className="flex h-screen w-full bg-[var(--color-background)] overflow-hidden">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          serverUser={serverUser}
          mounted={mounted}
        />

        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <Topbar toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)} serverUser={serverUser} />
          <main className="flex-1 overflow-y-auto bg-[var(--background)]">
            {children}
          </main>
        </div>
      </div>
    </NotificationProvider>
  );
}

