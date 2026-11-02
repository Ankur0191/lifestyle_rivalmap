-- Add the most relevant official Sincura white-label product page as a monitored source.
insert into public.intelligence_sources (
  organization_id, competitor_id, pillar_id, source_name, source_url, normalized_url,
  source_type, trust_level, monitoring_enabled, refresh_interval_minutes, configuration, created_by
)
select
  c.organization_id,
  c.id,
  'ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'::uuid,
  'The Sincura Group — White-label concierge services',
  'https://thesincuragroup.com/join/white-label.html',
  'https://thesincuragroup.com/join/white-label.html',
  'web',
  'primary',
  true,
  1440,
  jsonb_build_object(
    'origin','official_company_site',
    'verified_on','2026-11-02',
    'collection_mode','public_web',
    'source_scope','white_label_concierge_product'
  ),
  'b5f8dfb5-de42-4086-8c00-c1176634a64f'::uuid
from public.competitors c
where c.organization_id='a16128cf-ec00-41b6-a3cb-d6c1600ea356'::uuid
  and c.slug='sincura-group'
  and not exists (
    select 1 from public.intelligence_sources s
    where s.organization_id=c.organization_id
      and s.competitor_id=c.id
      and s.normalized_url='https://thesincuragroup.com/join/white-label.html'
  );