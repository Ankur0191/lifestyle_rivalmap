"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";

export default function CompetitorDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[CompetitorDetail] Route render failed", {
      name: error.name,
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#F0FAFB] px-5 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <p className="mt-5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-violet-600">
          Competitor intelligence
        </p>
        <h1 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900">
          This intelligence page couldn’t finish loading
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
          Your workspace data hasn’t been changed. Retry the page, or return to the competitor index while we recover this view.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[10px] text-slate-400">Reference: {error.digest}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
          >
            <RefreshCw className="h-4 w-4" /> Retry loading
          </button>
          <Link
            href="/competitors"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
          >
            <ArrowLeft className="h-4 w-4" /> Competitors
          </Link>
        </div>
      </div>
    </div>
  );
}
