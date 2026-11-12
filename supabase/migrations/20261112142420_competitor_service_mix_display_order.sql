-- Preserve the screenshot cohort's explicit display order.
-- Applied to lifestyle_rivalmap as migration 20261112142420.

alter table public.competitor_service_mix
  add column display_order integer not null default 100;

create index competitor_service_mix_display_order_idx
  on public.competitor_service_mix (organization_id, display_order)
  where is_active = true;
