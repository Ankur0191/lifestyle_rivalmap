// A lead requires more than one distinct publisher host. Preserve the original
// programme scope and never turn repeated wording into a confirmed win.
const canonical=s=>s.toLowerCase().replace(/\b(pvt|limited|ltd|llc|inc|plc|group|international|consulting)\b/g,"").replace(/[^a-z0-9]/g,"");
const families = {"natwest.com":"NatWest Group","rbs.co.uk":"NatWest Group","lloydsbank.com":"Lloyds","halifax.co.uk":"Lloyds","coutts.com":"NatWest Group"};
const aliases = {
 "tenlifestyle":"tentechnologies","tenlifestylemanagement":"tentechnologies",
 "prioritypass":"collinson","loungekey":"collinson","velocityblack":"velocityblackcapitalone",
 "lifestyleservices":"assurant","aspirelifestylesindia":"aspirelifestyles"
};
const normalize=s=>aliases[canonical(s)]||canonical(s);
const known=/\b(?:Dragon\s?Pass|Assurant|Thriwe|DreamFolks|Europ Assistance|Blacklane|Luxury Escapes|TLC Worldwide|Generali Global Assistance|Marm Assistance|Les Concierges|Concierge Plus|Allianz Partners)\b/gi;
const cue=/(?:[Pp]rovided by|[Oo]perated by|[Dd]elivered by|[Ff]ulfilled by|[Mm]anaged by|[Ss]ervice [Pp]rovider (?:for [^.!?]{1,65} )?is|powered by)\s+([A-Z][A-Za-z0-9-]+(?: [A-Z][A-Za-z0-9-]+){0,4})/g;
const ignore=/^(?:the |a |our |third party|mastercard|visa|international sos|the bank|bank |global |luxury concierge|service provider|customer|american express|aspire lifestyles|ten lifestyle)/i;

/** @param {{url:string,text:string,label:string}[]} docs @param {string[]} saved */
export function recurringProviders(docs,saved) {
  const excluded=new Set(saved.map(normalize));
  const index=new Map();
  for(const doc of docs) {
    let host;
    try {
      const u=new URL(doc.url);
      if(u.protocol!=="https:"||u.username||u.password)continue;
      host=u.hostname.replace(/^www\./,"");
    } catch {continue;}
    const text=doc.text.replace(/\s+/g," ");
    for(const regex of [known,cue])for(const match of text.matchAll(regex)){
      const name=match[1]||match[0], id=normalize(name);
      if(!id || id.length<4 || ignore.test(name)||excluded.has(id))continue;
      const start=match.index||0;
      const excerpt=text.slice(Math.max(0,start-145),start+195);
      if(!/concierge|golf|reservation|lounge|benefit|travel|dining|lifestyle|airport|member|privilege|voucher|experience|eSIM/i.test(excerpt))continue;
      const item=index.get(id)??{name,sources:new Map()};
      if(!item.sources.has(host))item.sources.set(host,{url:doc.url,label:doc.label,excerpt,host,family:families[host]||host});
      index.set(id,item);
    }
  }
  return [...index.values()].filter(item=>item.sources.size>=2).map(item=>{
    const sources=[...item.sources.values()];
    const families=new Set(sources.map(s=>s.family)).size;
    const direct=sources.filter(s=>/concierge|lifestyle management/i.test(s.excerpt)).length>=2;
    return {name:item.name,sources,families,direct};
  }).sort((a,b)=>b.families-a.families||a.name.localeCompare(b.name));
}
