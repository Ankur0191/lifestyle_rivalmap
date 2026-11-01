"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import RivalMapLoader from "@/components/ui/RivalMapLoader";
import { createClient } from "@/lib/supabase/client";
import {
  Building2, Globe, TrendingUp, Newspaper,
  BarChart2, Users, Briefcase, Link2,
  ChevronRight, ChevronLeft, Check, X
} from "lucide-react";

interface OnboardingData {
  name: string;
  domain: string;
  financialUrl: string;
  newsUrl: string;
  irUrl: string;
  boardUrl: string;
  executiveUrl: string;
  linkedinUrl: string;
}

const STEPS = [
  {
    id: "basics",
    title: "Provider / Competitor Basics",
    subtitle: "Required information to start tracking",
    fields: ["name", "domain"],
  },
  {
    id: "intel",
    title: "Intelligence Sources",
    subtitle: "Add URLs for automated market and company intelligence gathering — all optional, can be updated later",
    fields: ["financialUrl", "newsUrl", "irUrl", "boardUrl", "executiveUrl", "linkedinUrl"],
  },
];

const FIELD_CONFIG: Record<string, {
  label: string;
  placeholder: string;
  icon: React.ElementType;
  required?: boolean;
  hint?: string;
  type?: string;
}> = {
  name: {
    label: "Provider / Company Name",
    placeholder: "e.g. Quintessentially",
    icon: Building2,
    required: true,
  },
  domain: {
    label: "Provider Domain",
    placeholder: "e.g. quintessentially.com",
    icon: Globe,
    required: true,
    hint: "Just the domain — no https://",
  },
  financialUrl: {
    label: "Financial Intelligence Page",
    placeholder: "https://example.com/finance",
    icon: TrendingUp,
    hint: "Financial reports, annual results, or financial information page",
    type: "url",
  },
  newsUrl: {
    label: "News / Press Page",
    placeholder: "https://example.com/news",
    icon: Newspaper,
    hint: "News, media, or press releases page",
    type: "url",
  },
  irUrl: {
    label: "Investor Relations Page",
    placeholder: "https://example.com/investors",
    icon: BarChart2,
    hint: "IR page with earnings, filings, and shareholder information",
    type: "url",
  },
  boardUrl: {
    label: "Board of Directors Page",
    placeholder: "https://example.com/board",
    icon: Users,
    hint: "Page listing board members and governance",
    type: "url",
  },
  executiveUrl: {
    label: "Executive / Management Page",
    placeholder: "https://example.com/leadership",
    icon: Briefcase,
    hint: "Page listing the executive leadership team",
    type: "url",
  },
  linkedinUrl: {
    label: "LinkedIn Company Page",
    placeholder: "https://www.linkedin.com/company/example",
    icon: Link2,
    hint: "LinkedIn company profile URL",
    type: "url",
  },
};

export default function AddCompetitorPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<OnboardingData>({
    name: "",
    domain: "",
    financialUrl: "",
    newsUrl: "",
    irUrl: "",
    boardUrl: "",
    executiveUrl: "",
    linkedinUrl: "",
  });

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const isFirst = step === 0;

  function update(field: keyof OnboardingData, value: string) {
    setData((d) => ({ ...d, [field]: value }));
    setError(null);
  }

  function validateStep(): boolean {
    if (step === 0) {
      if (!data.name.trim()) { setError("Competitor name is required."); return false; }
      if (!data.domain.trim()) { setError("Company domain is required."); return false; }
      const dom = data.domain.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
      if (!/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(dom)) {
        setError("Please enter a valid domain (e.g. aspirelifestyles.com)");
        return false;
      }
    }
    return true;
  }

  function next() {
    if (!validateStep()) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function back() {
    setStep((s) => Math.max(s - 1, 0));
    setError(null);
  }

  async function handleSubmit() {
    if (!validateStep()) return;
    setSubmitting(true);
    setError(null);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      // Get the user's org membership
      type MemberRow = { organization_id: string };
      const { data: member } = await (supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle() as unknown as Promise<{ data: MemberRow | null; error: unknown }>);

      if (!member) {
        setError("You are not a member of any organization. Ask your admin to add you.");
        setSubmitting(false);
        return;
      }

      const cleanDomain = data.domain.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
      const slug = cleanDomain.replace(/\./g, "-").toLowerCase();

      const scrapingUrls: Record<string, string> = {};
      if (data.financialUrl.trim())  scrapingUrls.financial_url  = data.financialUrl.trim();
      if (data.newsUrl.trim())       scrapingUrls.news_url        = data.newsUrl.trim();
      if (data.irUrl.trim())         scrapingUrls.ir_url          = data.irUrl.trim();
      if (data.boardUrl.trim())      scrapingUrls.board_url       = data.boardUrl.trim();
      if (data.executiveUrl.trim())  scrapingUrls.executive_url   = data.executiveUrl.trim();
      if (data.linkedinUrl.trim())   scrapingUrls.linkedin_url    = data.linkedinUrl.trim();

      type InsertedCompetitor = { id: string; slug: string };
      const { data: competitor, error: insertError } = await (supabase
        .from("competitors")
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert({
          organization_id: member!.organization_id,
          name: data.name.trim(),
          slug,
          domain: cleanDomain,
          website: `https://${cleanDomain}`,
          scraping_urls: scrapingUrls,
          status: "tracked",
          is_tracked: true,
          is_primary: false,
        } as any)
        .select("id, slug")
        .single() as unknown as Promise<{ data: InsertedCompetitor | null; error: { code: string; message: string } | null }>);

      if (insertError) {
        if (insertError.code === "23505") {
          setError("A competitor with this domain already exists in your workspace.");
        } else {
          setError(insertError.message);
        }
        setSubmitting(false);
        return;
      }
      if (!competitor) {
        setError("Failed to save competitor. Please try again.");
        setSubmitting(false);
        return;
      }

      router.push(`/competitors/${competitor.slug}`);
      router.refresh();
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
      console.error(err);
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-full bg-gray-50/50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Add Competitor</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Step {step + 1} of {STEPS.length} — {current.subtitle}
          </p>
        </div>
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-gray-100">
        <div
          className="h-1 bg-[var(--color-brand-primary)] transition-all duration-500"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>

      {/* Step indicators */}
      <div className="bg-white border-b border-gray-100 px-6 py-3">
        <div className="flex items-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <button
                onClick={() => i < step && setStep(i)}
                className={`flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-full transition-all ${
                  i === step
                    ? "bg-[var(--color-brand-primary)]/10 text-[var(--color-brand-primary)]"
                    : i < step
                    ? "text-green-600 cursor-pointer"
                    : "text-gray-400 cursor-not-allowed"
                }`}
              >
                {i < step ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <span className="w-4 h-4 rounded-full border-2 border-current flex items-center justify-center text-[10px]">
                    {i + 1}
                  </span>
                )}
                {s.title}
              </button>
              {i < STEPS.length - 1 && (
                <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Form body */}
      <div className="flex-1 px-6 py-8 max-w-2xl w-full mx-auto">
        <div className="space-y-5">
          {current.fields.map((field) => {
            const cfg = FIELD_CONFIG[field as keyof typeof FIELD_CONFIG];
            const Icon = cfg.icon;
            const val = data[field as keyof OnboardingData];
            return (
              <div key={field}>
                <label className="block text-sm font-bold text-gray-800 mb-1.5">
                  {cfg.label}
                  {cfg.required && (
                    <span className="text-[var(--color-brand-primary)] ml-1">*</span>
                  )}
                  {!cfg.required && (
                    <span className="text-gray-400 font-medium ml-1.5 text-xs">(optional)</span>
                  )}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Icon className="w-4 h-4 text-gray-400" />
                  </div>
                  <input
                    id={`field-${field}`}
                    type={cfg.type ?? "text"}
                    value={val}
                    onChange={(e) => update(field as keyof OnboardingData, e.target.value)}
                    placeholder={cfg.placeholder}
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-gray-200 bg-white focus:border-[var(--color-brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 transition-all font-medium text-gray-900 placeholder:text-gray-400"
                  />
                </div>
                {cfg.hint && (
                  <p className="text-xs text-gray-400 mt-1 ml-0.5">{cfg.hint}</p>
                )}
              </div>
            );
          })}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700 font-medium flex items-start gap-2">
              <X className="w-4 h-4 mt-0.5 shrink-0" />
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="bg-white border-t border-gray-100 px-6 py-4 flex items-center justify-between">
        <button
          onClick={back}
          disabled={isFirst}
          className="flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-0 disabled:pointer-events-none"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-3">
          {isLast && (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
            >
              Skip optional fields
            </button>
          )}
          {isLast ? (
            <button
              id="competitor-save"
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-2 px-5 py-2.5 bg-[var(--color-brand-primary)] text-white text-sm font-bold rounded-lg hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 shadow-sm"
            >
              {submitting ? (
                <><RivalMapLoader variant="inline" title="Saving competitor" /> Saving…</>
              ) : (
                <><Check className="w-4 h-4" /> Save Competitor</>
              )}
            </button>
          ) : (
            <button
              id="competitor-next"
              onClick={next}
              className="flex items-center gap-1.5 px-5 py-2.5 bg-[var(--color-brand-primary)] text-white text-sm font-bold rounded-lg hover:opacity-90 active:scale-[0.98] transition-all shadow-sm"
            >
              Continue
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
