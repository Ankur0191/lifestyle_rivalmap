-- Live research queue. Observation dates do not establish launch or award dates.
create view public.rm_opportunity_signals with (security_invoker = true) as
with candidates as (
 select i.organization_id, 'news:'||i.id as signal_id,
 case
  when i.title ~* '\m(rfp|tender|request for proposals?)\M' and i.title ~* 'concierge|lifestyle|cardholder|premium banking' then 'Procurement'
  when i.title ~* 'concierge|lifestyle management|cardholder benefits' and i.title ~* '\m(appoints?|selected|selects?|partners?|partnership|contract|wins?|renews?|extends?)\M' and i.title !~* 'wins? (best|top)|appointed to represent|award' then 'Provider review'
  when i.title ~* '\m(cards?|cardholders?)\M' and i.title ~* '\m(launch(es|ed)?|introduces?|unveils?|rolls? out|debuts?|revamps?)\M'
   and i.title !~* '\m(debit|virtual|prepaid|crypto|stablecoin|gift|stolen|hackers?|breach|apple pay|google pay)\M' then 'Card launch research'
  when i.title ~* 'private banking|premium banking|affluent banking' and i.title ~* 'launch|expand|introduc|growth|invest' then 'Premium banking'
 end as kind,
 i.title, left(i.summary,420) as excerpt, i.source_url as url,
 coalesce(i.source_published_at,i.detected_at) as observed_at,
 case when i.source_published_at is null then 'Detected' else 'Published' end as date_label
 from public.intelligence_items i
 where i.verification_status::text not in ('rejected','disputed','false')
 union all
 select x.organization_id,'programme:'||x.id,'Programme research',
 b.name||' · '||p.name,left(x.evidence_text,420),x.source_url,x.last_seen_at,'Last observed'
 from public.counterparty_product_programmes x
 join public.ecosystem_entities b on b.organization_id=x.organization_id and b.id=x.owner_entity_id
 join public.ecosystem_entities p on p.organization_id=x.organization_id and p.id=x.product_entity_id
 where x.relationship_status::text in ('candidate','confirmed','verified')
 and x.product_category::text in ('CREDIT_CARD_PROGRAMME','PREMIUM_BANKING_PROGRAMME')
 and p.name !~* '\m(debit|prepaid|gift)\M|^credit cards?$'
 and x.source_url !~* '^https?://(www\.)?veryfi\.com/howto/banks-support'
 and length(trim(x.evidence_text))>0
), ranked as (
 select *,row_number() over(partition by organization_id,kind,lower(trim(title)),case when kind='Programme research' then url else '' end order by observed_at desc,signal_id) as seq
 from candidates where kind is not null and url ~* '^https?://[a-z0-9.-]+(/|$)'
 and observed_at <= now() and observed_at >= now()-interval '180 days'
)
select organization_id,signal_id,kind,title,excerpt,url,observed_at,date_label,
 case when observed_at < now()-interval '30 days' then 'Revalidate'
      when kind='Procurement' then 'Check deadline'
      when kind='Provider review' or title ~* 'world elite|world legend|infinite|platinum|premium|concierge|private banking' then 'Priority review'
      else 'Review' end as priority
from ranked where seq=1;
revoke all on public.rm_opportunity_signals from public,anon,authenticated;
grant select on public.rm_opportunity_signals to authenticated;
