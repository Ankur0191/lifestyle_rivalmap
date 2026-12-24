"use client";
import { useEffect, useState } from "react";
import type { FilterState } from "@/lib/types";
import BusinessServiceMix from "@/components/intel/BusinessServiceMix";
import { fetchBusinessServiceMix } from "./actions";
import type { ServiceMixCompany, ServiceMixEntry } from "@/data/serviceMix";

export default function WorkspaceServiceMix({filters, isCollapsed, onToggle}: { filters: FilterState; isCollapsed: boolean; onToggle: () => void }) {
  const [serviceMixCompanies, setServiceMixCompanies] = useState<ServiceMixCompany[]>([]);
  const [serviceMixEntries, setServiceMixEntries] = useState<ServiceMixEntry[]>([]);
  const [serviceMixCheckedAt, setServiceMixCheckedAt] = useState<string | null>(null);
  const [serviceMixLoading, setServiceMixLoading] = useState(true);
  const [serviceMixError, setServiceMixError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadLifestyleServiceMix() {
      setServiceMixLoading(true);
      setServiceMixError(null);
      try {
        const result = await fetchBusinessServiceMix();
        if (!active) return;
        setServiceMixCompanies(result.companies);
        setServiceMixEntries(result.entries);
        setServiceMixCheckedAt(result.checkedAt);
      } catch (error) {
        console.error("Failed to load Lifestyle service mix.", error);
        if (active) setServiceMixError("Could not load evidence-backed service positioning from the workspace.");
      } finally {
        if (active) setServiceMixLoading(false);
      }
    }
    void loadLifestyleServiceMix();
    return () => { active = false; };
  }, []);

  return (
          <BusinessServiceMix
            filters={filters}
            companies={serviceMixCompanies}
            entries={serviceMixEntries}
            checkedAt={serviceMixCheckedAt}
            isLoading={serviceMixLoading}
            loadError={serviceMixError}
            isCollapsed={isCollapsed}
            onToggle={onToggle}
          />
  );
}
