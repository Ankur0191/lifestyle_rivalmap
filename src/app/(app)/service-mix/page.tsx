"use client";
import { useState } from "react";
import WorkspaceServiceMix from "./WorkspaceServiceMix";

export default function ServiceMixPage() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
      <WorkspaceServiceMix
        filters={{ competitor: [], signal: [], geography: [], businessLine: [], function: [] }}
        isCollapsed={collapsed}
        onToggle={() => setCollapsed(value => !value)}
      />
    </div>
  );
}
