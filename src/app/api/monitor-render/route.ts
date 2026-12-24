import robotsParser from 'robots-parser';
import {extractText} from 'unpdf';
import {render} from './browser';
import {documentFor,reason,validate} from '../../../../supabase/functions/aspire-monitor/reader';
import markets from '../../../../supabase/functions/aspire-monitor/markets.json';
import sources from '../../../../supabase/functions/aspire-monitor/sources.json';

export const runtime='nodejs';
export const maxDuration=60;
const allowed=new Set([...markets,...sources].map(s=>s.url));
export async function POST(req:Request) {
  const ticket=req.headers.get('x-render-ticket');
  if(!ticket||!/^([a-f0-9]{64})$/.test(ticket))return new Response(null,{status:401});
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
  if(!base||!key)return new Response(null,{status:503});
  const grant=await fetch(base+'/rest/v1/rpc/rm_render_consume',{
    method:'POST',redirect:'error',cache:'no-store',headers:{apikey:key,'Content-Type':'application/json'},
    body:JSON.stringify({ticket}),signal:AbortSignal.timeout(5000)
  });
  if(!grant.ok)return new Response(null,{status:503});
  const url=await grant.json();
  if(!allowed.has(url))return new Response(null,{status:403});
  try{
    const doc=await documentFor(url,robotsParser,fetch,18000);
    const pages=doc.pdf?(await extractText(doc.bytes,{mergePages:false})).text:[await render(doc)];
    validate(pages.join(' '),url);
    if(JSON.stringify(pages).length>800000)throw Error('size');
    return Response.json({pages,pdf:doc.pdf},{headers:{'cache-control':'no-store'}});
  }catch(e){
    return Response.json({failure:reason(e,'render')},{status:422});
  }
}
