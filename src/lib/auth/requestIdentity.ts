import "server-only";
import {cache} from "react";
import {createServerSupabaseClient} from "@/lib/supabase/server";

// React scopes this verified identity to a single server request.
export const requestIdentity=cache(async()=>{
  const client=await createServerSupabaseClient();
  return client.auth.getUser();
});
