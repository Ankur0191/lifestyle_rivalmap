-- Business & Service Mix: tenant-scoped, evidence-backed competitor positioning.
-- Applied to the existing lifestyle_rivalmap Supabase project on 12 Nov 2026.

create table public.competitor_service_mix (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  competitor_id uuid not null,
  service_area text not null check (service_area in (
    'cardholder', 'luxury', 'travel', 'loyalty', 'employee', 'experiences', 'digital'
  )),
  presence_level text not null check (presence_level in (
    'strong', 'established', 'limited', 'not_evidenced'
  )),
  capabilities text[] not null default '{}'::text[],
  evidence_summary text not null default '',
  evidence_sources jsonb not null default '[]'::jsonb
    check (jsonb_typeof(evidence_sources) = 'array'),
  confidence text not null default 'low'
    check (confidence in ('high', 'medium', 'low')),
  checked_at timestamptz not null default now(),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  display_order integer not null default 100,
  constraint competitor_service_mix_org_competitor_area_key
    unique (organization_id, competitor_id, service_area),
  constraint competitor_service_mix_competitor_org_fkey
    foreign key (organization_id, competitor_id)
    references public.competitors (organization_id, id)
    on delete cascade
);

create index competitor_service_mix_org_area_idx
  on public.competitor_service_mix (organization_id, service_area, competitor_id)
  where is_active = true;

create index competitor_service_mix_org_competitor_idx
  on public.competitor_service_mix (organization_id, competitor_id)
  where is_active = true;

create index competitor_service_mix_display_order_idx
  on public.competitor_service_mix (organization_id, display_order)
  where is_active = true;

alter table public.competitor_service_mix enable row level security;

create policy competitor_service_mix_read
  on public.competitor_service_mix
  for select
  to authenticated
  using (
    app_private.has_pillar_code_access(
      organization_id,
      'business-client-intelligence'::text,
      'read'::text
    )
  );

create policy competitor_service_mix_insert
  on public.competitor_service_mix
  for insert
  to authenticated
  with check (
    app_private.has_pillar_code_access(
      organization_id,
      'business-client-intelligence'::text,
      'contribute'::text
    )
  );

create policy competitor_service_mix_update
  on public.competitor_service_mix
  for update
  to authenticated
  using (
    app_private.has_pillar_code_access(
      organization_id,
      'business-client-intelligence'::text,
      'contribute'::text
    )
  )
  with check (
    app_private.has_pillar_code_access(
      organization_id,
      'business-client-intelligence'::text,
      'contribute'::text
    )
  );

create policy competitor_service_mix_delete
  on public.competitor_service_mix
  for delete
  to authenticated
  using (
    app_private.has_pillar_code_access(
      organization_id,
      'business-client-intelligence'::text,
      'contribute'::text
    )
  );

grant select, insert, update, delete
  on public.competitor_service_mix to authenticated;
grant all on public.competitor_service_mix to service_role;
