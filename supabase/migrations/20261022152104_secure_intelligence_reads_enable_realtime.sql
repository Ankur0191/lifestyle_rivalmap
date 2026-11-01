-- Keep hiring and technology intelligence readable by authenticated workspace
-- members only. Child technology records are scoped through their parent asset.
-- The same tables are then added to the Realtime publication for live updates.

drop policy if exists "Org members can view hiring jobs" on public.hiring_jobs;
create policy "Org members can view hiring jobs"
on public.hiring_jobs for select to authenticated
using (
  exists (
    select 1 from public.organization_members om
    where om.organization_id = hiring_jobs.organization_id
      and om.user_id = (select auth.uid())
  )
);

drop policy if exists "Org members can view technology assets" on public.technology_assets;
create policy "Org members can view technology assets"
on public.technology_assets for select to authenticated
using (
  exists (
    select 1 from public.organization_members om
    where om.organization_id = technology_assets.organization_id
      and om.user_id = (select auth.uid())
  )
);

drop policy if exists "Org members can view technology observations" on public.technology_observations;
create policy "Org members can view technology observations"
on public.technology_observations for select to authenticated
using (
  exists (
    select 1
    from public.technology_assets a
    join public.organization_members om on om.organization_id = a.organization_id
    where a.id = technology_observations.asset_id
      and om.user_id = (select auth.uid())
  )
);

drop policy if exists "Org members can view technology detections" on public.technology_detections;
create policy "Org members can view technology detections"
on public.technology_detections for select to authenticated
using (
  exists (
    select 1
    from public.technology_observations o
    join public.technology_assets a on a.id = o.asset_id
    join public.organization_members om on om.organization_id = a.organization_id
    where o.id = technology_detections.observation_id
      and om.user_id = (select auth.uid())
  )
);

drop policy if exists "Org members can view technology changes" on public.technology_change_events;
create policy "Org members can view technology changes"
on public.technology_change_events for select to authenticated
using (
  exists (
    select 1
    from public.technology_assets a
    join public.organization_members om on om.organization_id = a.organization_id
    where a.id = technology_change_events.asset_id
      and om.user_id = (select auth.uid())
  )
);

do $$
declare target_table text;
begin
  foreach target_table in array array[
    'hiring_jobs',
    'technology_assets',
    'technology_observations',
    'technology_detections',
    'technology_change_events'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = target_table
    ) then
      execute format('alter publication supabase_realtime add table public.%I', target_table);
    end if;
  end loop;
end $$;
