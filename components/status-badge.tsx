"use client";

import { lifecycleLabel, type LifecycleStatus } from "@/lib/services";

export function StatusBadge({ status }: { status: LifecycleStatus }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" />
      {lifecycleLabel[status]}
    </span>
  );
}
