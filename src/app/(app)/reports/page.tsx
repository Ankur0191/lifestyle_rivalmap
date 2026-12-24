"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, FileText, ArrowUpRight } from "lucide-react";
import { useResearch } from "@/components/layout/Research";
import { useOrgContext } from "@/lib/context/OrgContext";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import type { Snapshot } from "../briefing/page";

async function downloadReport(company: string, snapshot: Snapshot) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  let y = 20;
  const block = (text: string, size = 11, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    for (const line of doc.splitTextToSize(text, 170)) {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 20, y);
      y += size * 0.45 + 1;
    }
    y += 4;
  };
  const period = snapshot.periods?.["7"];
  block("RivalMap | Executive report", 18, true);
  block(company, 15, true);
  block(
    "Seven-day briefing | Prepared " +
      new Date(snapshot.generated_at).toLocaleString(),
  );
  block(period?.executive_headline || "Executive summary", 13, true);
  block(period?.executive_summary || "No summary available.");
  for (const card of period?.cards || []) {
    block(card.headline, 13, true);
    block(card.description);
    block("Why it matters: " + card.why_it_matters);
    for (const source of card.sources || [])
      block(
        "Source: " + source.title + (source.url ? " - " + source.url : ""),
        9,
      );
  }
  doc.save(
    company.replace(/[^a-z0-9]+/gi, "-") +
      "-briefing-" +
      snapshot.snapshot_date +
      ".pdf",
  );
}

export default function Reports() {
  const { organizationId } = useOrgContext();
  const {
    companies,
    loading: companiesLoading,
    error: companyError,
  } = useResearch();
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    if (companiesLoading) return;
    let active = true;
    async function load() {
      try {
        if (!organizationId || !SUPABASE_CONFIGURED) throw Error();
        if (!companies.length) {
          if (active) setSnapshots([]);
          return;
        }
        const { data, error } = await createClient()
          .from("competitor_briefing_snapshots")
          .select(
            "id,competitor_id,snapshot_date,generated_at,periods,source_counts,status,model",
          )
          .eq("organization_id", organizationId)
          .in(
            "competitor_id",
            companies.map((c) => c.id),
          )
          .in("status", ["ready", "limited_evidence"])
          .order("generated_at", { ascending: false })
          .limit(200);
        if (error) throw error;
        if (active) setSnapshots((data || []) as unknown as Snapshot[]);
      } catch {
        if (active)
          setError(
            "Reports could not be loaded. Check workspace access and retry.",
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [organizationId, companies, companiesLoading]);
  const download = async (name: string, snapshot: Snapshot) => {
    setBusy(snapshot.id);
    try {
      await downloadReport(name, snapshot);
    } catch {
      setError("Unable to create PDF. Please try again.");
    } finally {
      setBusy(null);
    }
  };
  const reports = companies.flatMap((c) => {
    const snapshot = snapshots.find(
      (s) => s.competitor_id === c.id && s.periods?.["7"],
    );
    return snapshot ? [{ company: c, snapshot }] : [];
  });
  return (
    <section className="mx-auto max-w-6xl p-5 md:p-7 text-[var(--text-primary)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Reports</h1>
        <Link
          href="/briefing"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-medium"
        >
          Executive briefing <ArrowUpRight size={14} className="inline" />
        </Link>
      </div>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Download the latest prepared seven-day briefing for each tracked
        company.
      </p>
      {(error || companyError) && (
        <p role="alert" className="mt-4 text-sm">
          {error || companyError}
        </p>
      )}
      <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <h2 className="bg-[var(--surface-muted)] p-4 text-sm font-semibold">
          Available executive reports
        </h2>
        {loading || companiesLoading ? (
          <p className="p-5 text-sm">Loading reports…</p>
        ) : !reports.length ? (
          <p className="p-5 text-sm">
            No prepared reports available. Open Executive Briefing to prepare a
            report.
          </p>
        ) : (
          reports.map(({ company, snapshot }) => (
            <div
              key={snapshot.id}
              className="flex flex-wrap items-center gap-3 border-t border-[var(--border)] p-4"
            >
              <FileText className="shrink-0 text-[var(--accent)]" size={22} />
              <div className="min-w-0 flex-1">
                <Link
                  href={"/competitors/" + company.slug}
                  className="font-medium hover:underline"
                >
                  {company.name}
                </Link>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Prepared{" "}
                  {new Date(snapshot.generated_at).toLocaleDateString()} ·{" "}
                  {snapshot.status === "limited_evidence"
                    ? "Limited evidence"
                    : "7-day briefing"}
                </p>
              </div>
              <button
                disabled={busy !== null}
                data-activity="Download report" onClick={() => void download(company.name, snapshot)}
                className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm text-[var(--accent)] hover:bg-[var(--surface-muted)] disabled:opacity-50"
              >
                <Download size={16} />
                {busy === snapshot.id ? "Preparing…" : "PDF"}
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
