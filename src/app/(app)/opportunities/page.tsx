import markets from "../../../../supabase/functions/aspire-monitor/markets.json";
import MarketDirectory from "./MarketDirectory";
import MarketDemo from "./MarketDemo";
import Monitor from "./Monitor";
import Link from "next/link";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { createServerSupabaseClient, SUPABASE_CONFIGURED } from "@/lib/supabase/server";

const guidance: Record<string, string> = {
  "Card launch research": "Find the issuer’s benefits guide and concierge terms. Check eligibility, geography and the named operator before approaching the cards team.",
  "Programme research": "Confirm the product on an issuer page and look for a current benefits guide. A catalogue entry alone cannot establish a launch.",
  "Provider review": "Check both parties’ announcements. Verify who delivers the service, the programme scope and any documented end date.",
  "Premium banking": "Check the market and eligibility criteria, then compare the bank’s benefits with Aspire’s local service coverage.",
  Procurement: "Verify the original tender, submission deadline and eligibility before assigning a bid owner.",
};
const filters = ["All", "Check deadline", "Priority review", "Review", "Revalidate"];

export default async function Opportunities({searchParams}: {searchParams: Promise<{queue?: string;market?:string;bank?:string}>}) {
  const {queue,market,bank}=await searchParams;
  if (!SUPABASE_CONFIGURED) return <MarketDirectory initialMarket={market} initialBank={bank} accounts={markets.map(m=>({...m,failed:false,checked:null,versions:[]}))} historyError={false}/>;
  const {tenant, serverUser} = await getTenantContext();
  if (!tenant || serverUser?.member?.organizationId !== tenant.id)
    return <p className="p-8">Select an active workspace to review opportunities.</p>;
  if (tenant.id === "a16128cf-ec00-41b6-a3cb-d6c1600ea356") return <MarketDemo key={JSON.stringify([market,bank])} organizationId={tenant.id} market={market} bank={bank} />;

  const selected = filters.find(f => f === queue) ?? "All";
  const db = await createServerSupabaseClient();
  const {data, error} = await db.from("rm_opportunity_signals").select("*")
    .eq("organization_id",tenant.id).order("observed_at",{ascending:false}).order("signal_id").limit(500);
  if (error) return <div role="alert" className="p-8">Could not load opportunities. <Link className="underline" href="/opportunities">Try again</Link></div>;
  const items = data.filter(item => selected === "All" || item.priority === selected)
    .sort((a,b) => filters.indexOf(a.priority)-filters.indexOf(b.priority));
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-7 text-foreground sm:px-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-brand-primary">Business development · Last 180 days</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Opportunities</h1>
        <p className="mt-2 max-w-3xl text-sm text-[var(--text-secondary)]">Review card launches, providers and procurement leads. Each entry is a research lead. Multiple reports may cover one event. Recheck evidence older than 30 days.</p>
      </header>
      <Monitor organizationId={tenant.id} />
      <nav aria-label="Review queues" className="flex flex-wrap gap-2">
        {filters.map(f => <Link key={f} href={{pathname:"/opportunities",query:{queue:f}}}
          aria-current={selected === f ? "page" : undefined}
          className={`rounded-full border border-border px-4 py-2 text-sm font-bold ${selected === f ? "bg-slate-900 text-white" : "bg-surface hover:border-brand-primary"}`}>
          {f} · {f === "All" ? data.length : data.filter(i=>i.priority===f).length}
        </Link>)}
      </nav>
      {data.length===500 && <p>Showing the latest 500 records.</p>}
      {!items.length && <p className="rounded-xl border border-border bg-surface p-6">No visible evidence matches this queue.</p>}
      <section className="divide-y divide-[var(--border)] rounded-2xl border border-border bg-surface">
        {items.map((item,index) => <details key={item.signal_id} open={index===0} className="group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[var(--text-secondary)]">
                <span className="rounded-md bg-indigo-50 px-2 py-1 text-indigo-800">{item.kind}</span>
                {item.priority} · {item.date_label} {new Date(item.observed_at).toLocaleDateString("en-GB",{timeZone:"UTC"})}
              </div>
              <h2 className="mt-2 text-base font-bold">{item.title}</h2>
            </div>
            <ChevronDown size={18} className="shrink-0 group-open:rotate-180"/>
          </summary>
          <div className="mt-4 grid gap-4 text-sm leading-relaxed md:grid-cols-2">
            <div>
              <p className="mb-1 font-bold">Source record</p>
              <p className="break-words text-[var(--text-secondary)]">{item.excerpt || "Open the source to review the full report."}</p>
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 font-bold text-brand-primary underline">
                {item.url.split("/")[2]} <ArrowUpRight size={15}/>
              </a>
            </div>
            <div className="rounded-xl bg-[var(--background)] p-4">
              <p className="mb-1 font-bold">Next step</p>
              {item.priority==="Revalidate" && "Check that the programme is still active. "}
              {guidance[item.kind]}
            </div>
          </div>
        </details>)}
      </section>
    </div>
  );
}
