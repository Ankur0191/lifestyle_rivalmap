import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient, SUPABASE_CONFIGURED } from "@/lib/supabase/server";
import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { recurringProviders } from "@/lib/intelligence/recurrence";

export default async function Discovery(){
  if(!SUPABASE_CONFIGURED) return <p>Connect a workspace to discover providers.</p>;
  const {tenant,serverUser}=await getTenantContext();
  if(!tenant||serverUser?.member?.organizationId!==tenant.id)return <p>Workspace access required.</p>;
  const db:SupabaseClient=await createServerSupabaseClient();
  const [companies,sources,history,news,relationships]=await Promise.all([
    db.from("competitors").select("name").eq("organization_id",tenant.id),
    db.from("rm_monitors").select("id,label,url").eq("organization_id",tenant.id).eq("enabled",true),
    db.from("rm_monitor_versions").select("monitor_id,findings").eq("organization_id",tenant.id).order("observed_at",{ascending:false}).limit(900),
    db.from("intelligence_items").select("title,summary,source_url").eq("organization_id",tenant.id).in("verification_status",["verified","reported","corroborated"]).order("detected_at",{ascending:false}).limit(750),
    db.from("relationship_evidence").select("page_title,supporting_text,source_url").eq("organization_id",tenant.id).order("observed_at",{ascending:false}).limit(1000)
  ]);
  if(companies.error)return <p>Cannot check the saved company list.</p>;
  const docs:{label:string;url:string;text:string}[]=[];
  for(const s of sources.data??[]){
    const v=history.data?.find(h=>h.monitor_id===s.id);
    if(v)docs.push({label:s.label,url:s.url,text:v.findings.map((f:{quote:string})=>f.quote).join(" ")});
  }
  for(const n of news.data??[])docs.push({label:n.title,url:n.source_url,text:n.title+" "+(n.summary??"")});
  for(const r of relationships.data??[])if(r.supporting_text)docs.push({label:r.page_title||"Relationship evidence",url:r.source_url,text:r.supporting_text});
  const leads=recurringProviders(docs,companies.data.map(c=>c.name));
  return <main className="rm-view max-w-5xl">
    <Link className="font-bold text-brand-primary" href="/competitors">← Companies</Link>
    <h1 className="rm-title">Potential competitors</h1>
    <p className="text-sm text-[var(--text-secondary)]">Providers mentioned on two or more sites. Open the sources to check their role before treating them as competitors.</p>
    {[sources,history,news,relationships].some(r=>r.error)&&<p role="alert">Some sources could not be loaded. Coverage is incomplete.</p>}
    {!leads.length && <p>No unsaved providers matched the evidence threshold.</p>}
    {leads.map(item=><section key={item.name} className="space-y-3 rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{item.name}</h2>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">{item.sources.length} sites · {item.families} {item.families===1?"group":"groups"}</span>
      </div>
      <p className="text-sm font-bold">{item.families===1?"One issuer group · monitor for more evidence":item.direct?"Concierge overlap · verify service scope":"Related services · check who delivers the benefit"}</p>
      <p className="text-sm">{item.direct?"Compare service scope, countries and delivery model with Aspire before adding a competitor.":"Check whether Aspire could partner with this provider or compete for the same benefit."}</p>
      {item.sources.map((s:{url:string;label:string;host:string;excerpt:string;family:string})=><details key={s.host} className="border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer font-semibold">{s.host} · {s.label}</summary>
        <blockquote className="my-2 break-words">{s.excerpt}</blockquote>
        <a href={s.url} target="_blank" rel="noreferrer" className="font-bold text-brand-primary underline">Inspect source ↗</a>
      </details>)}
    </section>)}
  </main>;
}
