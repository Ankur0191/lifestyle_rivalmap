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
  if (/^(source|redirect|size|content type|no readable|scope|challenge|PDF |render |empty |wrong product)/.test(error.message))
    return error.message.slice(0,70);
  const detail = /timeout|timed out|abort/i.test(error.name+' '+error.message) ? 'timeout' :
    /tls|certificate|cert_/i.test(error.message) ? 'TLS' :
    /dns|enotfound/i.test(error.message) ? 'DNS' : 'network';
  return stage+' '+detail;
}

export function eligible(message) {
  return /^(?:size|source (?:timeout|network|DNS|50[0234])|no readable text|empty dynamic page|PDF parse)$/.test(message);
}

export function validate(text,url) {
  const clean=text.replace(/\s+/g,' ').trim();
  if (/captcha challenge|access denied|just a moment\.\.\.|verify you are human|unusual traffic|request rejected|checking your browser/i.test(clean.slice(0,600)))
    throw Error('challenge');
  if (clean.length<150) throw Error('no readable text');
  if (/yes\.bank\.in\/personal-banking\/yes-individual\/cards\/credit-cards$/.test(url) && !/marquee/i.test(clean))
    throw Error('empty dynamic page');
}

// Callers validate the URL against the two public source manifests.
// Only follow same-origin redirects. Never follow an authentication flow.
export async function documentFor(url,request=fetch,timeout=15000,maxBytes=3000000) {
  const root=new URL(url);
  if(root.protocol!=='https:' || root.username || root.password)throw Error('scope');
  let u=root;
  const visited=new Set();
  for(let i=0;i<=5;i++){
    if(visited.has(u.href))throw Error('redirect loop');
    visited.add(u.href);
    let res;
    try {
      res=await request(u,{redirect:'manual',signal:AbortSignal.timeout(timeout),
        headers:{'user-agent':agent,'accept-language':'en-US,en;q=0.8',
          accept:'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.1'}});
    } catch(e){throw Error(reason(e,'source'));}
    if(redirects.includes(res.status)){
      await res.body?.cancel();
      u=redirectTarget(u,res.headers.get('location'));
      continue;
    }
    if(!res.ok){
      await res.body?.cancel();
      throw Error('source '+res.status);
    }
    let bytes;
    try {bytes=await bounded(res,maxBytes);}
    catch(e){throw Error(reason(e,'source'));}
    const pdf=new TextDecoder().decode(bytes.slice(0,5))==='%PDF-';
    const type=res.headers.get('content-type')||'';
    if(!pdf&&!/text\/html|application\/xhtml\+xml/i.test(type))throw Error('content type');
    if(!pdf && /\.pdf$/i.test(root.pathname))throw Error('PDF expected');
    return {bytes,pdf,type,url:u.href};
  }
  throw Error('redirect limit');
}
