"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { readCompanyScope, setCompanyParam } from "./workspace-links";

/** URL is the source of truth; refresh/back and shared links retain the selected company. */
export function useCompanyScope() {
  const params = useSearchParams();
  const scope = useMemo(() => readCompanyScope(params), [params]);
  const setCompany = (name: string) => {
    if (scope?.name === name) return;
    const url = new URL(window.location.href);
    setCompanyParam(url.searchParams, name);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  };
  return { scope, setCompany, params };
}
