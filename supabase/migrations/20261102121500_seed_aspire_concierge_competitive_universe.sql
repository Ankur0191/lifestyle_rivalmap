-- Seed Aspire's lifestyle-concierge competitive universe from verified company sources.
-- Re-runnable: competitors are keyed by workspace + slug and source URLs are deduplicated.
-- No financial/headcount estimates are seeded; unknown values remain unknown.

with seed as (
  select *
  from (values
    (
      'aspire-lifestyles',
      'Aspire Lifestyles',
      'aspirelifestyles.com',
      'https://www.aspirelifestyles.com/',
      'Workspace focal company: customer and employee loyalty solutions, premium concierge, travel services, benefits and experiences.',
      'market_reference',
      true,
      array['Corporate concierge and loyalty programmes','Cardholder and employee concierge','Travel services and benefits','Experiences and lifestyle partnerships']::text[],
      array['Global','North America','Europe','Asia Pacific','Middle East']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://www.aspirelifestyles.com/about/','https://www.aspirelifestyles.com/services/concierge/']),
        'governance', jsonb_build_object('boardUrls', '[]'::jsonb, 'executiveUrls', '[]'::jsonb, 'shareholderUrls', '[]'::jsonb),
        'linkedin', jsonb_build_object()
      ),
      jsonb_build_object('classification','workspace_focal_company','verified_on','2026-11-02','note','Primary organisation represented by this workspace.')
    ),
    (
      'ten-technologies-group',
      'Ten Technologies Group',
      'tenlifestylegroup.com',
      'https://tenlifestylegroup.com/',
      'Global technology-enabled customer-experience and loyalty platform for financial institutions and premium brands; renamed from Ten Lifestyle Group in September 2026.',
      'competitor',
      false,
      array['Bank and cardholder concierge','Travel, dining and entertainment','Corporate loyalty programmes','Digital platform and AI-enabled personalisation']::text[],
      array['Global','Europe','North America','Asia Pacific','Middle East']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://tenlifestylegroup.com/investors/','https://tenlifestylegroup.com/faqs/']),
        'financial', jsonb_build_object('irUrls', array['https://tenlifestylegroup.com/investors/'],'annualReportUrls', '[]'::jsonb,'quarterlyUrls','[]'::jsonb,'filingUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','direct','previous_name','Ten Lifestyle Group','name_change_effective','2026-09-01','verified_on','2026-11-02','positioning','Listed, technology-led concierge and loyalty platform with financial-institution and premium-brand clients.')
    ),
    (
      'john-paul',
      'John Paul',
      'johnpaul.com',
      'https://www.johnpaul.com/',
      'Accor group company providing premium concierge, experiences and events, and loyalty marketing programmes for luxury, finance, mobility and hospitality brands.',
      'competitor',
      false,
      array['Premium concierge services','Experiences and events','Loyalty programme design and management','VIP travel and access']::text[],
      array['Europe','North America','Middle East']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://www.johnpaul.com/en/group/john-paul-accor-business-accelerator']),
        'governance', jsonb_build_object('boardUrls','[]'::jsonb,'executiveUrls',array['https://www.johnpaul.com/en/group/john-paul-accor-business-accelerator'],'shareholderUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','direct','parent','Accor','verified_on','2026-11-02','positioning','White-label B2B concierge and loyalty operator backed by Accor.')
    ),
    (
      'quintessentially',
      'Quintessentially Group',
      'quintessentially.com',
      'https://quintessentially.com/',
      'Global luxury lifestyle management group serving private members, corporates and brands through concierge, travel, events, access and business services.',
      'competitor',
      false,
      array['Private and corporate concierge','Lifestyle management','Travel and experiences','Brand events and audience engagement']::text[],
      array['Global','Europe','North America','Middle East','Asia Pacific']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://quintessentially.com/about','https://quintessentially.com/page/corporate-top-employees']),
        'governance', jsonb_build_object('boardUrls','[]'::jsonb,'executiveUrls',array['https://quintessentially.com/about'],'shareholderUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','direct_and_adjacent','verified_on','2026-11-02','positioning','Global private and corporate lifestyle management and brand-experience group.')
    ),
    (
      'sincura-group',
      'The Sincura Group',
      'thesincuragroup.com',
      'https://www.thesincuragroup.com/',
      'Global luxury concierge and lifestyle management provider with white-label services for corporate clients, banks and premium brands.',
      'competitor',
      false,
      array['White-label corporate concierge','Private lifestyle management','Travel, dining and VIP access','Events and member experiences']::text[],
      array['Global','United Kingdom','Europe','Middle East','North America']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://www.thesincuragroup.com/','https://www.thesincuragroup.com/concierge.html']),
        'governance', jsonb_build_object('boardUrls','[]'::jsonb,'executiveUrls',array['https://thesincuragroup.com/about-us.html'],'shareholderUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','direct','verified_on','2026-11-02','positioning','White-label concierge supplier with published corporate case studies and CRM/technology capability.')
    ),
    (
      'knightsbridge-circle',
      'Knightsbridge Circle',
      'knightsbridgecircle.com',
      'https://www.knightsbridgecircle.com/',
      'Invitation-only private lifestyle management and concierge club with dedicated personal managers and highly personalised service.',
      'competitor',
      false,
      array['Private concierge and lifestyle management','Travel and international arrangements','Residences and household management','Family, wellness and education support']::text[],
      array['Global','United Kingdom','Europe','Middle East','Asia Pacific']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://www.knightsbridgecircle.com/about']),
        'governance', jsonb_build_object('boardUrls','[]'::jsonb,'executiveUrls',array['https://www.knightsbridgecircle.com/about'],'shareholderUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','adjacent_private_membership','verified_on','2026-11-02','positioning','Ultra-premium private concierge benchmark; not positioned as a scaled bank/card white-label operator.')
    ),
    (
      'innerplace',
      'Innerplace Concierge',
      'innerplace.co.uk',
      'https://www.innerplace.co.uk/',
      'Private concierge membership provider serving individuals, families, family offices and corporations with hospitality, travel, events and access.',
      'competitor',
      false,
      array['Private concierge membership','Corporate concierge packages','Restaurants and private members clubs','Travel and events access']::text[],
      array['United Kingdom','Europe','Global']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://www.innerplace.co.uk/']),
        'governance', jsonb_build_object('boardUrls','[]'::jsonb,'executiveUrls','[]'::jsonb,'shareholderUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','adjacent_private_and_corporate','verified_on','2026-11-02','positioning','Boutique London-led private and corporate concierge memberships.')
    ),
    (
      'pure-entertainment-group',
      'Pure Entertainment Group',
      'purentonline.com',
      'https://purentonline.com/',
      'Bespoke global luxury concierge and advisory firm serving high- and ultra-high-net-worth individuals, businesses, institutions and brands.',
      'competitor',
      false,
      array['Bespoke luxury concierge','Luxury travel planning','Private and corporate concierge','Experiences and strategic advisory']::text[],
      array['Global','North America','Europe','Middle East','Asia Pacific']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://purentonline.com/company-profile/','https://purentonline.com/services/what-we-do/']),
        'governance', jsonb_build_object('boardUrls','[]'::jsonb,'executiveUrls',array['https://purentonline.com/company-profile/'],'shareholderUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','adjacent_bespoke_concierge','verified_on','2026-11-02','positioning','Boutique global concierge and advisory firm; public company profile describes service since 2007.')
    ),
    (
      'sienna-charles',
      'Sienna Charles',
      'siennacharles.com',
      'https://siennacharles.com/',
      'Membership-based ultra-luxury travel and lifestyle concierge for ultra-high-net-worth individuals, families and family offices.',
      'competitor',
      false,
      array['Ultra-luxury travel concierge','Lifestyle management','Dining and event access','Yachts, villas and private aviation']::text[],
      array['Global','North America','Europe','Middle East','Asia Pacific']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://siennacharles.com/press','https://siennacharles.com/luxury-lifestyle-concierge']),
        'governance', jsonb_build_object('boardUrls','[]'::jsonb,'executiveUrls',array['https://siennacharles.com/about/our-founder'],'shareholderUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','adjacent_ultra_luxury_membership','verified_on','2026-11-02','positioning','Ultra-high-net-worth private concierge benchmark; service pages state a highly selective member profile.')
    ),
    (
      'collinson',
      'Collinson Group',
      'collinsongroup.com',
      'https://www.collinsongroup.com/',
      'Adjacent travel-experience and loyalty platform provider serving banks, airlines and premium brands through airport experiences, membership programmes and engagement solutions.',
      'market_reference',
      false,
      array['Customer loyalty strategy','Airport lounge and travel experiences','Membership programmes','Digital travel benefits']::text[],
      array['Global','Europe','North America','Asia Pacific','Middle East']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://www.collinsongroup.com/en-GB/newsroom/priority-pass-to-accelerate-travel-innovation-backed-by-the-collinson-groups-500-million-pound-growth-programme']),
        'financial', jsonb_build_object('irUrls',array['https://www.collinsongroup.com/en-GB/about-us'],'annualReportUrls','[]'::jsonb,'quarterlyUrls','[]'::jsonb,'filingUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','adjacent_market_reference','verified_on','2026-11-02','positioning','Travel benefits and customer-engagement ecosystem; adjacent rather than a pure concierge operator.')
    ),
    (
      'velocity-black-capital-one',
      'Velocity Black (Capital One)',
      'capitalone.com',
      'https://www.capitalone.com/',
      'Digital concierge brand acquired by Capital One in 2023; technology and digital-experience benchmark, not an independent competitor entity.',
      'market_reference',
      false,
      array['Digital concierge','Travel and entertainment discovery','Shopping and dining experiences','Technology-enabled human assistance']::text[],
      array['Global','North America']::text[],
      jsonb_build_object(
        'news', jsonb_build_object('newsUrls', array['https://www.capitalone.com/about/newsroom/velocity-black-acquisition/']),
        'financial', jsonb_build_object('irUrls',array['https://www.capitalone.com/about/newsroom/velocity-black-acquisition/'],'annualReportUrls','[]'::jsonb,'quarterlyUrls','[]'::jsonb,'filingUrls','[]'::jsonb)
      ),
      jsonb_build_object('classification','adjacent_digital_benchmark','parent','Capital One','acquired_on','2023-06-01','verified_on','2026-11-02','positioning','Acquired digital concierge platform; retained as a technology benchmark, not an independent peer.')
    )
  ) as t(slug,name,domain,website,description,provider_type,is_primary,core_services,key_markets,scraping_urls,metadata)
)
insert into public.competitors (
  organization_id,name,slug,domain,website,description,provider_type,status,is_primary,is_tracked,
  core_services,key_markets,scraping_urls,metadata,added_by
)
select
  'a16128cf-ec00-41b6-a3cb-d6c1600ea356'::uuid,
  s.name,s.slug,s.domain,s.website,s.description,s.provider_type,'tracked',s.is_primary,true,
  s.core_services,s.key_markets,s.scraping_urls,s.metadata,
  'b5f8dfb5-de42-4086-8c00-c1176634a64f'::uuid
from seed s
on conflict (organization_id,slug) do nothing;

with source_seed as (
  select *
  from (values
    ('aspire-lifestyles','Aspire Lifestyles — Company overview','https://www.aspirelifestyles.com/about/','web','b4073530-625c-4a1f-addd-efd54b0606cd'),
    ('aspire-lifestyles','Aspire Lifestyles — Concierge services','https://www.aspirelifestyles.com/services/concierge/','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),

    ('ten-technologies-group','Ten Technologies Group — Company overview','https://tenlifestylegroup.com/about-ten/','web','b4073530-625c-4a1f-addd-efd54b0606cd'),
    ('ten-technologies-group','Ten Technologies Group — Investor relations and FY2026 updates','https://tenlifestylegroup.com/investors/','press_release','99e47f7a-f04d-4fe7-97c1-a97fdc9f3c35'),
    ('ten-technologies-group','Ten — Concierge service overview','https://tenlifestylegroup.com/faqs/','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),

    ('john-paul','John Paul — Premium concierge service','https://www.johnpaul.com/en/expertises/premium-concierge-service','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),
    ('john-paul','John Paul — Accor group and business accelerator','https://www.johnpaul.com/en/group/john-paul-accor-business-accelerator','web','b4073530-625c-4a1f-addd-efd54b0606cd'),

    ('quintessentially','Quintessentially — Company overview','https://quintessentially.com/about','web','b4073530-625c-4a1f-addd-efd54b0606cd'),
    ('quintessentially','Quintessentially — Corporate concierge for employees','https://quintessentially.com/page/corporate-top-employees','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),

    ('sincura-group','The Sincura Group — Company and service overview','https://www.thesincuragroup.com/','web','b4073530-625c-4a1f-addd-efd54b0606cd'),
    ('sincura-group','The Sincura Group — Concierge and corporate services','https://www.thesincuragroup.com/concierge.html','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),
    ('sincura-group','The Sincura Group — About and senior staff','https://thesincuragroup.com/about-us.html','web','aecaa1fb-c904-4fe1-bedb-00b9c8553771'),

    ('knightsbridge-circle','Knightsbridge Circle — Company and operating model','https://www.knightsbridgecircle.com/about','web','b4073530-625c-4a1f-addd-efd54b0606cd'),

    ('innerplace','Innerplace Concierge — Membership and corporate concierge','https://www.innerplace.co.uk/','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),

    ('pure-entertainment-group','Pure Entertainment Group — Company profile','https://purentonline.com/company-profile/','web','b4073530-625c-4a1f-addd-efd54b0606cd'),
    ('pure-entertainment-group','Pure Entertainment Group — Services','https://purentonline.com/services/what-we-do/','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),

    ('sienna-charles','Sienna Charles — Company and membership overview','https://siennacharles.com/','web','b4073530-625c-4a1f-addd-efd54b0606cd'),
    ('sienna-charles','Sienna Charles — Luxury lifestyle concierge','https://siennacharles.com/luxury-lifestyle-concierge','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),
    ('sienna-charles','Sienna Charles — Luxury travel concierge','https://siennacharles.com/luxury-travel-concierge','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),
    ('sienna-charles','Sienna Charles — Founder profile','https://siennacharles.com/about/our-founder','web','aecaa1fb-c904-4fe1-bedb-00b9c8553771'),

    ('collinson','Collinson Group — Company overview','https://www.collinsongroup.com/en-GB/about-us','web','b4073530-625c-4a1f-addd-efd54b0606cd'),
    ('collinson','Collinson International — Customer engagement and travel experiences','https://www.collinsongroup.com/en-GB/our-companies/collinson-international','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),
    ('collinson','Priority Pass — Membership and travel experience network','https://www.collinsongroup.com/en-GB/our-companies/collinson-international/priority-pass','web','ecf15a61-9ec5-4b28-a6a9-034ad0d7d6a7'),

    ('velocity-black-capital-one','Capital One — Velocity Black acquisition announcement','https://www.capitalone.com/about/newsroom/velocity-black-acquisition/','press_release','0c62ff01-e7ae-4518-beb5-f47fc179f304')
  ) as t(competitor_slug,source_name,source_url,source_type,pillar_id)
)
insert into public.intelligence_sources (
  organization_id,competitor_id,pillar_id,source_name,source_url,normalized_url,source_type,
  trust_level,monitoring_enabled,refresh_interval_minutes,configuration,created_by
)
select
  'a16128cf-ec00-41b6-a3cb-d6c1600ea356'::uuid,
  c.id,
  ss.pillar_id::uuid,
  ss.source_name,
  ss.source_url,
  lower(regexp_replace(regexp_replace(trim(ss.source_url), '/+$', ''), '#.*$', '')),
  ss.source_type,
  'primary',
  true,
  1440,
  jsonb_build_object(
    'origin','official_company_site',
    'verified_on','2026-11-02',
    'collection_mode','public_web',
    'source_scope','company_and_service_profile'
  ),
  'b5f8dfb5-de42-4086-8c00-c1176634a64f'::uuid
from source_seed ss
join public.competitors c
  on c.organization_id='a16128cf-ec00-41b6-a3cb-d6c1600ea356'::uuid
 and c.slug=ss.competitor_slug
where not exists (
  select 1
  from public.intelligence_sources existing
  where existing.organization_id=c.organization_id
    and existing.competitor_id=c.id
    and existing.normalized_url=lower(regexp_replace(regexp_replace(trim(ss.source_url), '/+$', ''), '#.*$', ''))
);
notify pgrst, 'reload schema';
