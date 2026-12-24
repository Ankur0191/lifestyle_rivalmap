import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import markets from "../../../../supabase/functions/aspire-monitor/markets.json";
import MarketDirectory from "./MarketDirectory";

type Source = {competitor_id:string;id:string;url:string;failure:string|null;checked_at:string|null};
type Snapshot = {monitor_id:string;observed_at:string;pdf:boolean;baseline:boolean;
  findings:{name:string|null;quote:string;page:number}[];advice:string|null};

export default async function MarketDemo({organizationId,market,bank}:{organizationId:string;market?:string;bank?:string}) {
  const db:SupabaseClient = await createServerSupabaseClient();
  const {data,error}=await db.from("rm_monitors").select("id,url,checked_at,failure,competitor_id").eq("channel","Programme")
    .eq("organization_id",organizationId).eq("enabled",true).returns<Source[]>();
  if(error || !data.length) return <p className="p-8">No accessible market sources for this workspace.</p>;
  const sources=new Map(data.map(row=>[row.url,row]));
  const [history,{data:profiles}]=await Promise.all([db.from("rm_monitor_versions").select("monitor_id,observed_at,pdf,baseline,findings,advice")
    .eq("organization_id",organizationId).in("monitor_id",data.map(s=>s.id))
    .order("observed_at",{ascending:false}).limit(500).returns<Snapshot[]>(),
    db.from("competitors").select("id,slug").eq("organization_id",organizationId).in("id",data.map(s=>s.competitor_id))]);
  const accounts=markets.flatMap(item=>{
    const source=sources.get(item.url);
    if(!source) return [];
    const snapshots=history.data?.filter(v=>v.monitor_id===source.id)??[];
    return [{...item,slug:profiles?.find(c=>c.id===source.competitor_id)?.slug as string|undefined,checked:source.checked_at,failed:!!source.failure,versions:snapshots.slice(0,2)}];
  });
  return <MarketDirectory initialMarket={market} initialBank={bank} accounts={accounts} historyError={!!history.error}/>;
}
