"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useOrgContext } from "@/lib/context/OrgContext";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import type { CompetitorRow } from "@/lib/supabase/types";
import Link from "next/link";
import CompanyLogo from "@/components/ui/CompanyLogo";
import { Pin, X, PinOff } from "lucide-react";

type Company = Pick<
  CompetitorRow,
  | "id"
  | "slug"
  | "domain"
  | "name"
  | "employees"
  | "growth"
  | "revenue"
  | "key_markets"
  | "core_business"
  | "is_primary"
  | "updated_at"
>;
function useResearchData() {
  const { organizationId, userId } = useOrgContext();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [pins, setPins] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pinError, setPinError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!organizationId || !userId || !SUPABASE_CONFIGURED)
          throw new Error();
        const client = createClient();
        const rows = await client
            .from("competitors")
            .select(
              "id,slug,name,domain,key_markets,core_business:core_services,is_primary,updated_at",
            )
            .eq("organization_id", organizationId)
            .eq("is_tracked", true)
            .order("name");
        if (!active) return;
        if (rows.error) throw rows.error;
        setCompanies(rows.data.map(c=>({...c,core_business:c.core_business??[],employees:null,revenue:null,growth:null})));
        const stored = JSON.parse(localStorage.getItem("rm:pins:"+organizationId+":"+userId) || "[]");
        if (Array.isArray(stored)) setPins(rows.data.filter(c=>stored.includes(c.id)).map(c=>c.id));
      } catch {
        if (active)
          setError(
            "Unable to load tracked companies. Check workspace access and reload.",
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [organizationId, userId]);
  async function toggle(id: string) {
    if (!organizationId || !userId || busy) return;
    const remove = pins.includes(id);
    setBusy(true);
    try {
      const next = remove ? pins.filter(x=>x!==id) : [...pins,id];
      localStorage.setItem("rm:pins:"+organizationId+":"+userId,JSON.stringify(next));
      setPins(next);
      setPinError("");
    } catch {
      setPinError(
        "Could not save your pin. Check workspace access and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return { companies, pins, busy, loading, error, pinError, toggle };
}
const Context = createContext<ReturnType<typeof useResearchData> | null>(null);
export function ResearchProvider({ children }: { children: ReactNode }) {
  const data = useResearchData();
  return <Context.Provider value={data}>{children}</Context.Provider>;
}
export function useResearch() {
  const data = useContext(Context);
  if (!data) throw Error("Missing ResearchProvider");
  return data;
}
const metrics = [
  ["Reported revenue", (c: Company) => c.revenue],
  ["Employees", (c: Company) => c.employees],
  ["Reported growth", (c: Company) => c.growth],
  ["Core business", (c: Company) => c.core_business?.join(" · ")],
  ["Key markets", (c: Company) => c.key_markets?.join(" · ")],
  [
    "Profile updated",
    (c: Company) => new Date(c.updated_at).toLocaleDateString(),
  ],
] as const;
export default function Research({ compare = false }: { compare?: boolean }) {
  const { companies, pins, busy, loading, error, pinError, toggle } =
    useResearch();
  const [selected, setSelected] = useState<string[] | null>(null);
  const [query, setQuery] = useState("");
  const ids =
    selected ??
    [
      ...new Set([
        ...pins,
        ...companies.filter((c) => c.is_primary).map((c) => c.id),
        ...companies.map((c) => c.id),
      ]),
    ]
      .filter((id) => companies.some((c) => c.id === id))
      .slice(0, 2);
  const columns = ids.flatMap((id) => companies.filter((c) => c.id === id));
  const visible = companies
    .filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(pins.includes(b.id)) - Number(pins.includes(a.id)));
  return (
    <section className="mx-auto max-w-6xl p-5 md:p-7 text-[var(--text-primary)]">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <Link href="/competitors" className="text-sm text-[var(--accent)]">
            Competitors
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">
            {compare ? "Compare companies" : "Pinned companies"}
          </h1>
        </div>
        <Link
          className="rounded-lg bg-[var(--surface)] border border-[var(--border)] px-4 py-2 text-[var(--accent)] text-sm font-medium"
          href={compare ? "/pinned" : "/compare"}
        >
          {compare ? "Manage pins" : "Compare companies"} →
        </Link>
      </div>
      <p className="mt-2 mb-5 text-sm text-[var(--text-secondary)]">
        {compare
          ? "Select two to four companies. Revenue is shown as reported, without currency conversion."
          : "Pin companies for direct access from the sidebar. Pins are saved on this browser."}
      </p>
      {loading
        ? "Loading companies…"
        : error ||
          (!companies.length ? (
            <Link href="/onboarding/competitor/new">
              Add your first competitor →
            </Link>
          ) : compare ? (
            <>
              <div className="flex flex-wrap gap-2 items-center mb-4">
                {columns.map((c) => (
                  <button
                    key={c.id}
                    aria-label={"Remove " + c.name}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] py-2 px-3 text-sm font-medium"
                    onClick={() => setSelected(ids.filter((id) => id !== c.id))}
                  >
                    {c.name}
                    <X size={14} />
                  </button>
                ))}
                {ids.length < Math.min(companies.length, 4) && (
                  <select
                    value=""
                    aria-label="Add a company"
                    className="text-sm rounded-lg p-2 text-[var(--accent)] bg-[var(--surface)] border border-[var(--border)]"
                    onChange={(e) => setSelected([...ids, e.target.value])}
                  >
                    <option disabled value="">
                      + Add company
                    </option>
                    {companies
                      .filter((c) => !ids.includes(c.id))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                )}
                <small className="ml-auto text-[var(--text-secondary)]">
                  {columns.length} of 4 selected
                </small>
              </div>
              {columns.length < 2 ? (
                "Select at least two companies."
              ) : (
                <div className="overflow-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[var(--surface-muted)]">
                      <tr>
                        <th className="p-5">Company</th>
                        {columns.map((c) => (
                          <th className="min-w-48 p-5" key={c.id}>
                            <Link
                              className="flex items-center gap-2 text-[var(--text-primary)] hover:underline"
                              href={"/competitors/" + c.slug}
                            >
                              <CompanyLogo
                                name={c.name}
                                companyId={c.id}
                                domain={c.domain}
                                size={28}
                              />
                              {c.name}
                            </Link>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.map(([label, get]) => (
                        <tr
                          key={label}
                          className="border-t border-[var(--border)] align-top"
                        >
                          <th
                            scope="row"
                            className="px-5 py-4 min-w-40 font-medium text-[var(--text-secondary)]"
                          >
                            {label}
                          </th>
                          {columns.map((c) => (
                            <td className="px-5 py-4 tabular-nums" key={c.id}>
                              {get(c) || "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <>
              {pinError && <p role="alert">{pinError}</p>}
              <div className="rounded-2xl overflow-hidden bg-[var(--surface)] border border-[var(--border)]">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="text-sm font-semibold">
                    {pins.length} pinned · {companies.length} tracked
                  </span>
                  <input
                    type="search"
                    aria-label="Search companies"
                    placeholder="Search companies"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="px-3 py-2 border border-[var(--border)] bg-[var(--background)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] rounded-lg w-full sm:w-72 text-sm"
                  />
                </div>
                {!visible.length && "No matching companies."}
                {visible.map((c) => {
                  const pinned = pins.includes(c.id);
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 border-t border-[var(--border)] px-5 py-3 text-sm hover:bg-[var(--surface-muted)]"
                    >
                      <Link
                        className="flex items-center gap-3 font-medium hover:underline"
                        href={"/competitors/" + c.slug}
                      >
                        <CompanyLogo
                          name={c.name}
                          companyId={c.id}
                          domain={c.domain}
                          size={32}
                        />
                        {c.name}
                        {c.is_primary && (
                          <small className="hidden sm:inline text-[var(--text-secondary)]">
                            Your company
                          </small>
                        )}
                      </Link>
                      <button
                        aria-pressed={pinned}
                        disabled={busy}
                        onClick={() => toggle(c.id)}
                        className="flex gap-2 items-center rounded-xl px-4 py-2 text-sm aria-pressed:bg-[var(--surface-muted)] text-[var(--accent)]"
                      >
                        {pinned ? <PinOff size={16} /> : <Pin size={16} />}
                        {pinned ? "Unpin" : "Pin"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ))}
    </section>
  );
}
