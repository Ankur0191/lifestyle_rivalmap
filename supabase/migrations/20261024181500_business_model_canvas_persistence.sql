create table if not exists public.business_model_canvases (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  competitor_id uuid not null references public.competitors(id) on delete cascade,
  content jsonb not null default '{"version":1,"edits":{},"removed":[],"added":{}}'::jsonb,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_model_canvases_org_competitor_unique unique (organization_id, competitor_id)
);

create index if not exists business_model_canvases_org_idx
  on public.business_model_canvases (organization_id);

create or replace function public.set_business_model_canvas_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  return new;
end;
$$;

drop trigger if exists business_model_canvases_updated_at on public.business_model_canvases;
create trigger business_model_canvases_updated_at
  before update on public.business_model_canvases
  for each row execute function public.set_business_model_canvas_updated_at();

alter table public.business_model_canvases enable row level security;

drop policy if exists "business model canvases readable by workspace members" on public.business_model_canvases;
create policy "business model canvases readable by workspace members"
  on public.business_model_canvases
  for select to authenticated
  using (
    exists (
      select 1
      from public.organization_members om
      join public.competitors c
        on c.id = business_model_canvases.competitor_id
       and c.organization_id = business_model_canvases.organization_id
      where om.organization_id = business_model_canvases.organization_id
        and om.user_id = auth.uid()
    )
  );

drop policy if exists "business model canvases editable by workspace editors" on public.business_model_canvases;
create policy "business model canvases editable by workspace editors"
  on public.business_model_canvases
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.organization_members om
      join public.competitors c
        on c.id = business_model_canvases.competitor_id
       and c.organization_id = business_model_canvases.organization_id
      where om.organization_id = business_model_canvases.organization_id
        and om.user_id = auth.uid()
        and om.role in ('owner', 'admin', 'member')
    )
  );

drop policy if exists "business model canvases updatable by workspace editors" on public.business_model_canvases;
create policy "business model canvases updatable by workspace editors"
  on public.business_model_canvases
  for update to authenticated
  using (
    exists (
      select 1
      from public.organization_members om
      join public.competitors c
        on c.id = business_model_canvases.competitor_id
       and c.organization_id = business_model_canvases.organization_id
      where om.organization_id = business_model_canvases.organization_id
        and om.user_id = auth.uid()
        and om.role in ('owner', 'admin', 'member')
    )
  )
  with check (
    exists (
      select 1
      from public.organization_members om
      join public.competitors c
        on c.id = business_model_canvases.competitor_id
       and c.organization_id = business_model_canvases.organization_id
      where om.organization_id = business_model_canvases.organization_id
        and om.user_id = auth.uid()
        and om.role in ('owner', 'admin', 'member')
    )
  );

grant select, insert, update on public.business_model_canvases to authenticated;
