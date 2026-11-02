-- Align the notification center with the current workspace-scoped schema.
-- The base notifications table is per-user and already has RLS. Add pillar
-- classification plus isolated per-user dismissal/reminder state.

alter table public.notifications
  add column if not exists pillar text not null default 'operational';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.notifications'::regclass
      and conname = 'notifications_pillar_check'
  ) then
    alter table public.notifications
      add constraint notifications_pillar_check
      check (pillar in ('digital', 'service', 'operational'));
  end if;
end
$$;

create index if not exists notifications_org_user_pillar_created_idx
  on public.notifications (organization_id, user_id, pillar, created_at desc);

create table if not exists public.notification_user_state (
  notification_id uuid not null references public.notifications(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  dismissed_at timestamptz,
  reminder_at timestamptz,
  reminder_fired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (notification_id, user_id)
);

create index if not exists notification_user_state_reminders_idx
  on public.notification_user_state (user_id, organization_id, reminder_at)
  where reminder_at is not null and reminder_fired_at is null;

create index if not exists notification_user_state_dismissed_idx
  on public.notification_user_state (user_id, organization_id, dismissed_at)
  where dismissed_at is not null;

alter table public.notifications enable row level security;
alter table public.notification_user_state enable row level security;

revoke all on table public.notification_user_state from anon, public, authenticated;
grant select, insert, update on table public.notification_user_state to authenticated;

drop policy if exists "Users read own notification state" on public.notification_user_state;
create policy "Users read own notification state"
  on public.notification_user_state
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.notifications n
      where n.id = notification_user_state.notification_id
        and n.organization_id = notification_user_state.organization_id
        and n.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users create own notification state" on public.notification_user_state;
create policy "Users create own notification state"
  on public.notification_user_state
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.notifications n
      where n.id = notification_user_state.notification_id
        and n.organization_id = notification_user_state.organization_id
        and n.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users update own notification state" on public.notification_user_state;
create policy "Users update own notification state"
  on public.notification_user_state
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.notifications n
      where n.id = notification_user_state.notification_id
        and n.organization_id = notification_user_state.organization_id
        and n.user_id = (select auth.uid())
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.notifications n
      where n.id = notification_user_state.notification_id
        and n.organization_id = notification_user_state.organization_id
        and n.user_id = (select auth.uid())
    )
  );

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'notifications'
    )
  then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end
$$;

notify pgrst, 'reload schema';

comment on table public.notification_user_state is
  'Per-user dismissal and reminder state for workspace notifications; shared notification rows remain intact.';
