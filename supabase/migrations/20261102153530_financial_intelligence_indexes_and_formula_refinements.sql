-- Follow-up refinements for the financial-intelligence foundation.
-- Applied to lifestyle_rivalmap on 2026-11-02 as migration
-- financial_intelligence_indexes_and_formula_refinements.

create index if not exists idx_financial_commentary_document_fk
  on public.financial_commentary (organization_id, competitor_id, document_id);
create index if not exists idx_financial_commentary_source_fk
  on public.financial_commentary (organization_id, competitor_id, source_id);
create index if not exists idx_financial_documents_source_fk
  on public.financial_documents (organization_id, competitor_id, source_id);
create index if not exists idx_financial_jobs_document_fk
  on public.financial_extraction_jobs (organization_id, competitor_id, document_id);
create index if not exists idx_financial_jobs_source_fk
  on public.financial_extraction_jobs (organization_id, competitor_id, source_id);
create index if not exists idx_financial_facts_document_fk
  on public.financial_facts (organization_id, competitor_id, document_id);
create index if not exists idx_financial_facts_intelligence_item_fk
  on public.financial_facts (organization_id, intelligence_item_id);
create index if not exists idx_financial_facts_metric_fk
  on public.financial_facts (metric_code);
create index if not exists idx_financial_facts_source_fk
  on public.financial_facts (organization_id, competitor_id, source_id);
create index if not exists idx_financial_guidance_document_fk
  on public.financial_guidance (organization_id, competitor_id, document_id);
create index if not exists idx_financial_guidance_metric_fk
  on public.financial_guidance (metric_code);
create index if not exists idx_financial_guidance_source_fk
  on public.financial_guidance (organization_id, competitor_id, source_id);
create index if not exists idx_financial_industry_profiles_metric_fk
  on public.financial_industry_metric_profiles (metric_code);
create index if not exists idx_financial_market_observations_source_fk
  on public.financial_market_observations (organization_id, competitor_id, source_id);
create index if not exists idx_financial_ratio_components_fact_fk
  on public.financial_ratio_components (organization_id, competitor_id, fact_id);
create index if not exists idx_financial_ratio_components_input_metric_fk
  on public.financial_ratio_components (input_metric_code);
create index if not exists idx_financial_ratio_components_market_fk
  on public.financial_ratio_components (organization_id, competitor_id, market_observation_id);
create index if not exists idx_financial_ratios_metric_fk
  on public.financial_ratios (metric_code);
create index if not exists idx_financial_segments_document_fk
  on public.financial_segments (organization_id, competitor_id, document_id);
create index if not exists idx_financial_segments_source_fk
  on public.financial_segments (organization_id, competitor_id, source_id);
create index if not exists idx_financial_signals_intelligence_item_fk
  on public.financial_signals (organization_id, intelligence_item_id);
create index if not exists idx_financial_signals_metric_fk
  on public.financial_signals (metric_code);
create index if not exists idx_financial_signals_ratio_fk
  on public.financial_signals (organization_id, competitor_id, related_ratio_id);

insert into public.financial_metric_catalog
(metric_code,metric_name,metric_kind,category,description,canonical_unit,formula_spec,required_input_codes,requires_public_listing,display_precision,metadata)
values
('period_end_common_shares','Period-end Common Shares Outstanding','reported_fact','valuation','Common shares outstanding at the balance-sheet or valuation date; use for book value per share.','shares','{}'::jsonb,ARRAY[]::text[],false,0,'{}'::jsonb)
on conflict (metric_code) do update set
  metric_name=excluded.metric_name,
  metric_kind=excluded.metric_kind,
  category=excluded.category,
  description=excluded.description,
  canonical_unit=excluded.canonical_unit,
  updated_at=now();

update public.financial_metric_catalog
set formula_spec='{"op":"divide","numerator":"total_equity","denominator":"period_end_common_shares"}'::jsonb,
    required_input_codes=ARRAY['total_equity','period_end_common_shares']::text[],
    description='Common shareholders’ book equity divided by period-end common shares outstanding for the relevant share class.',
    metadata=metadata || '{"uses_period_end_shares":true}'::jsonb,
    updated_at=now()
where metric_code='book_value_per_share';

update public.financial_metric_catalog
set metadata=metadata || '{"preferred_dividends_missing_policy":"assume_zero_only_if_company_has_no_preferred_class_or_source_confirms_zero;otherwise_mark_partial"}'::jsonb,
    updated_at=now()
where metric_code='eps';

alter table public.financial_ratios
  drop constraint if exists financial_ratios_unique_result;

create unique index if not exists financial_ratios_natural_key_uidx
  on public.financial_ratios (
    organization_id, competitor_id, metric_code, period_type,
    coalesce(period_start, '-infinity'::date),
    coalesce(period_end, '-infinity'::date),
    coalesce(as_of_date, '-infinity'::date),
    calculation_version
  );
