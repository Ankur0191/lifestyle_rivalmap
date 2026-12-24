"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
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
  const path=usePathname();
  const [isSidebarCollapsed, setCollapsed] = useState(true);
  function setIsSidebarCollapsed(value:boolean){
    setCollapsed(value);
    if(window.innerWidth>=1024)try{localStorage.setItem("rm:compact-nav",String(value));}catch{}
  }
  useEffect(()=>{document.getElementById("workspace-content")?.scrollTo(0,0)},[path]);
  useEffect(()=>{
    const resize=()=>{
      let compact=window.innerWidth<1024;
      if(!compact)try{compact=localStorage.getItem("rm:compact-nav")==="true"}catch{}
      setCollapsed(compact);
    };
    const media=window.matchMedia("(min-width: 1024px)");
    const mobile=window.matchMedia("(max-width: 767px)");
    resize();
    media.addEventListener("change",resize);
    mobile.addEventListener("change",resize);
    return ()=>{media.removeEventListener("change",resize);mobile.removeEventListener("change",resize)};
  },[]);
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
          <main id="workspace-content" className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[var(--background)]">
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
        onOpenExplorer={() => router.push("/analytics")}
      />
    </ResearchProvider>
    </NotificationProvider>
    </FinancialCurrencyProvider>
  );
}
