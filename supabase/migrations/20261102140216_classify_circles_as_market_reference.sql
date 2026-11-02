update public.competitors
set provider_type='market_reference',
    metadata = coalesce(metadata,'{}'::jsonb) || jsonb_build_object(
      'classification','adjacent_market_reference',
      'note','Employee experience, workplace hospitality and corporate concierge benchmark; not a direct premium cardholder concierge peer.'
    ),
    updated_at=now()
where organization_id='a16128cf-ec00-41b6-a3cb-d6c1600ea356'::uuid
  and slug='circles'
  and provider_type='competitor';