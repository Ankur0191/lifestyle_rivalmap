const service = /concierge|lifestyle (?:management|services?|privileges)|global experiences|cardholder benefits|travel (?:assistance|agent)|24.7 assistance|priority pass|airport (?:lounge|limousine|transfer|meet)|lounge access|golf (?:privileges|benefits|access)|dining (?:privileges|deals|benefits)|travel (?:privileges|benefits)|platinum card benefits|marquee credit card|travel (?:&|and) lifestyle|aspire lifestyles?|ten lifestyle group|international sos|dragonpass|thriwe/i;
const provider = /aspire lifestyles?|ten lifestyle(?: management| group)?|ten technologies group|international sos|velocity black|quintessentially|circles concierge|john paul concierge/i;
const role = /provided by|managed by|operated by|administered by|delivered by|serviced by|fulfilled by|designated travel agent|in partnership with|appointed|replaced by/i;
const normalize = s => s.replace(/\s+/g,' ').trim();

export function inspect(pages) {
  const findings = [];
  for (const [i, page] of pages.entries()) {
    const text = normalize(page);
    for (const m of text.matchAll(new RegExp(service,'ig'))) {
      const start = Math.max(0, m.index-140);
      const quote = text.slice(start,m.index+260);
      const name = quote.match(provider)?.[0] || null;
      const key = name || m[0];
      if (findings.some(f => f.key.toLowerCase()===key.toLowerCase())) continue;
      findings.push({key, page:i+1, quote, name, roleCue:!!name && role.test(quote)});
      if (findings.length >= 24) break;
    }
    if (findings.length >= 24) break;
  }
  return findings.sort((a,b)=>Number(b.roleCue)-Number(a.roleCue)).slice(0,8);
}

export function changes(before, after) {
  const names = rows => [...new Set(rows.map(f=>f.name?.toLowerCase()).filter(Boolean))];
  const old = names(before), next = names(after);
  return {added:next.filter(n=>!old.includes(n)), removed:old.filter(n=>!next.includes(n))};
}

export function discover(base, links) {
  const root = new URL(base);
  const result = new Map();
  for (const [href,label] of links) {
    try {
      const u = new URL(href,root);
      if (u.origin !== root.origin || u.username || u.password || u.search || u.protocol!=='https:') continue;
      u.hash='';
      if (u.href===root.href || u.href.length>450 || /login|sign-in|apply|register|logout|privacy|cookie|contact-us/i.test(u.pathname)) continue;
      const title = normalize(label).slice(0,130);
      const s = u.pathname+' '+title;
      if (!/concierge|world[- ]elite|platinum|infinite|premium[- ]bank|credit[- ]card|cardholder|benefits|lifestyle|terms.and.conditions/i.test(s)) continue;
      result.set(u.href,{url:u.href, label:title||u.pathname.slice(-100),rank:/concierge|\.pdf|world[- ]elite|infinite/i.test(s)?1:2});
    } catch { /* malformed source link */ }
  }
  return [...result.values()].sort((a,b)=>a.rank-b.rank).slice(0,6);
}

export async function bounded(response, maxBytes) {
  if (!response.body || Number(response.headers.get('content-length'))>maxBytes) throw Error('size');
  let size=0;
  const chunks=[];
  for await (const chunk of response.body) {
    size+=chunk.length;
    if (size>maxBytes) throw Error('size');
    chunks.push(chunk);
  }
  const result=new Uint8Array(size);
  let offset=0;
  for (const chunk of chunks) {result.set(chunk,offset);offset+=chunk.length;}
  return result;
}

// A changed corporate page is a research signal, not evidence of a new vacancy or a deal.
export function channelFindings(pages,channel) {
  const category = {
    News:/partnership|premium|affluent|launch|cardholder|credit card|press release|dividend|reports? results|concierge|loyalty|expansion|acquisition|announc|appoint/i,
    Hiring:/vacanc|search jobs|job search|view jobs|open positions|open roles|job openings|product manager|relationship manager|director|analyst|concierge|loyalty|partnerships|customer experience/i,
    Financials:/earnings|quarterly|financial results|annual report|revenue|net (?:profit|income)|fiscal year/i,
    Governance:/board of directors|appointed|chairperson|chairman|executive officer|independent director|management team/i,
    Benefits:/concierge|provided by|provider|thriwe|dragonpass|assurant|fulfilled by|in partnership with/i,
  }[channel];
  if (!category) return inspect(pages);
  const seen=new Set();
  const out=[];
  for (const [i,page] of pages.entries()) {
    for (const line of page.split(/\n+|(?<=[.!?])\s+/)) {
      const hit=line.search(category);
      if(hit<0||line.length<18) continue;
      const quote=normalize(line.slice(Math.max(0,hit-95),hit+220));
      if(seen.has(quote)) continue;
      seen.add(quote);
      out.push({page:i+1,key:channel,quote,name:null,roleCue:false});
      if (out.length>=8) return out;
    }
  }
  return out;
}
