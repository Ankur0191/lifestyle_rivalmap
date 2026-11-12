"use client";

import { useState, useEffect } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import type { ServerUser } from "@/lib/auth/types";
import { NotificationProvider } from "@/components/notifications/NotificationCenter";
import WorkspaceThemeSync from "./WorkspaceThemeSync";

interface AppShellProps {
  children: React.ReactNode;
  serverUser: ServerUser | null;
}

export default function AppShell({ children, serverUser }: AppShellProps) {
  // Start collapsed=true on both server and client to prevent hydration mismatch.
  // After mount, open the sidebar automatically on desktop screens.
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Open sidebar by default on medium+ screens
    if (window.innerWidth >= 768) {
      setIsSidebarCollapsed(false);
    }
  }, []);

  return (
    <NotificationProvider>
      <WorkspaceThemeSync />
      <div className="flex h-screen w-full bg-[var(--color-background)] overflow-hidden">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          serverUser={serverUser}
          mounted={mounted}
        />

        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <Topbar toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)} serverUser={serverUser} />
          <main className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain bg-[#F7F9FC]">
            {children}
          </main>
        </div>
      </div>
    </NotificationProvider>
  );
}

