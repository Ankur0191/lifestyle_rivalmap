import { bounded } from './core.js';

export const agent = 'RivalMapBot/1.0';
const redirects = [301,302,303,307,308];
export function redirectTarget(current,location) {
  if (!location) throw Error('redirect missing');
  const next = new URL(location,current);
  next.hash = '';
  if (next.origin!==current.origin || next.protocol!=='https:' || next.username || next.password ||
      /\/(login|logout|auth|sign-in|apply|register)(\/|$)/i.test(next.pathname))
    throw Error('redirect outside scope');
  return next;
}

export function reason(error,stage) {
  if (/^(robots|source|redirect|size|content type|no readable|crawl delay|scope|challenge|PDF |render |empty |wrong product)/.test(error.message))
    return error.message.slice(0,70);
  const detail = /timeout|timed out|abort/i.test(error.name+' '+error.message) ? 'timeout' :
    /tls|certificate|cert_/i.test(error.message) ? 'TLS' :
    /dns|enotfound/i.test(error.message) ? 'DNS' : 'network';
  return stage+' '+detail;
}

export function eligible(message) {
  return /^(?:robots (?:timeout|network|DNS)|source (?:timeout|network|DNS|50[0234])|no readable text|empty dynamic page|PDF parse)$/.test(message);
}

export function validate(text,url) {
  const clean=text.replace(/\s+/g,' ').trim();
  if (/captcha challenge|access denied|just a moment\.\.\.|verify you are human|unusual traffic|request rejected|checking your browser/i.test(clean.slice(0,600)))
    throw Error('challenge');
  if (clean.length<150) throw Error('no readable text');
  if (/yes\.bank\.in\/personal-banking\/yes-individual\/cards\/credit-cards$/.test(url) && !/marquee/i.test(clean))
    throw Error('empty dynamic page');
}

// Fetch only a manifest entry or a bounded, same-origin redirect. Check every target.
export async function documentFor(url,robotsParser,request=fetch,timeout=15000) {
  const root=new URL(url);
  const get=async (u,stage)=>{
    try {
      return await request(u,{redirect:'manual',signal:AbortSignal.timeout(timeout),
        headers:{'user-agent':agent,'accept-language':'en-US,en;q=0.8',
          accept:stage==='robots'?'text/plain,*/*;q=0.1':'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.1'}});
    } catch(e){throw Error(reason(e,stage));}
  };
  const body=async (res,limit,stage)=>{
    try{return await bounded(res,limit);}catch(e){throw Error(reason(e,stage));}
  };
  let rules, u=new URL('/robots.txt',root);
  for(let i=0;i<=3;i++){
    const res=await get(u,'robots');
    if(redirects.includes(res.status)){
      await res.body?.cancel();
      if(i===3)throw Error('redirect limit');
      u=redirectTarget(u,res.headers.get('location'));
      continue;
    }
    if(res.status===404){await res.body?.cancel();break;}
    if(!res.ok)throw Error('robots '+res.status);
    const txt=new TextDecoder().decode(await body(res,512000,'robots'));
    if(/<html|<!doctype html/i.test(txt))throw Error('robots HTML');
    rules=robotsParser(root.origin+'/robots.txt',txt);
    break;
  }
  const permits=href=>rules?.isAllowed(href,'RivalMapBot')!==false;
  const delay=rules?.getCrawlDelay('RivalMapBot')||0;
  if(delay>10)throw Error('crawl delay');
  u=root;
  for(let i=0;i<=3;i++){
    if(!permits(u.href))throw Error('robots');
    if(delay)await new Promise(r=>setTimeout(r,delay*1000));
    const res=await get(u,'source');
    if(redirects.includes(res.status)){
      await res.body?.cancel();
      u=redirectTarget(u,res.headers.get('location'));
      continue;
    }
    if(!res.ok)throw Error('source '+res.status);
    const bytes=await body(res,3000000,'source');
    const pdf=new TextDecoder().decode(bytes.slice(0,5))==='%PDF-';
    const type=res.headers.get('content-type')||'';
    if(!pdf&&!/text\/html|application\/xhtml\+xml/i.test(type))throw Error('content type');
    if(!pdf && /\.pdf$/i.test(root.pathname))throw Error('PDF expected');
    return {bytes,pdf,type,url:u.href,permits,delay};
  }
  throw Error('redirect limit');
}
