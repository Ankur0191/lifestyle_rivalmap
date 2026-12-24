import {getTenantContext} from "@/lib/tenant/getTenantContext";
import {SUPABASE_CONFIGURED} from "@/lib/supabase/server";
import {fetchAllCompetitors} from "./actions";
import Companies from "./Companies";

export default async function CompaniesPage(){
  if(!SUPABASE_CONFIGURED)return <p className="rm-view">Connect a workspace to view companies.</p>;
  const {tenant,serverUser}=await getTenantContext();
  if(!tenant||serverUser?.member?.organizationId!==tenant.id)return <p className="rm-view">Workspace access required.</p>;
  try{
    const rows=await fetchAllCompetitors(tenant.id);
    return <Companies key={tenant.id} initialRows={rows} initialError={null}/>;
  }catch{
    return <Companies initialRows={[]} initialError="Could not load the company directory."/>;
  }
}
