-- Per-user notification dismissal and reminders.
-- Keep the underlying intelligence event shared and immutable from the inbox UI.
create table if not exists public.intelligence_notification_user_state (
  notification_id uuid not null references public.intelligence_notifications(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  dismissed_at timestamptz,
  reminder_at timestamptz,
  reminder_fired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (notification_id, user_id)
);

create index if not exists idx_intelligence_notification_user_state_reminders
  on public.intelligence_notification_user_state (user_id, organization_id, reminder_at)
  where reminder_at is not null and reminder_fired_at is null;

create index if not exists idx_intelligence_notification_user_state_dismissed
  on public.intelligence_notification_user_state (user_id, organization_id, dismissed_at)
  where dismissed_at is not null;

alter table public.intelligence_notification_user_state enable row level security;

revoke all on table public.intelligence_notification_user_state from anon, public;
grant select, insert, update on table public.intelligence_notification_user_state to authenticated;

drop policy if exists "Users can view their notification state" on public.intelligence_notification_user_state;
create policy "Users can view their notification state"
  on public.intelligence_notification_user_state
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.organization_members om
      where om.user_id = (select auth.uid())
        and om.organization_id = intelligence_notification_user_state.organization_id
    )
    and exists (
      select 1 from public.intelligence_notifications n
      where n.id = intelligence_notification_user_state.notification_id
        and n.organization_id = intelligence_notification_user_state.organization_id
    )
  );

drop policy if exists "Users can create their notification state" on public.intelligence_notification_user_state;
create policy "Users can create their notification state"
  on public.intelligence_notification_user_state
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.organization_members om
      where om.user_id = (select auth.uid())
        and om.organization_id = intelligence_notification_user_state.organization_id
    )
    and exists (
      select 1 from public.intelligence_notifications n
      where n.id = intelligence_notification_user_state.notification_id
        and n.organization_id = intelligence_notification_user_state.organization_id
    )
  );

drop policy if exists "Users can update their notification state" on public.intelligence_notification_user_state;
create policy "Users can update their notification state"
  on public.intelligence_notification_user_state
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.organization_members om
      where om.user_id = (select auth.uid())
        and om.organization_id = intelligence_notification_user_state.organization_id
    )
    and exists (
      select 1 from public.intelligence_notifications n
      where n.id = intelligence_notification_user_state.notification_id
        and n.organization_id = intelligence_notification_user_state.organization_id
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.organization_members om
      where om.user_id = (select auth.uid())
        and om.organization_id = intelligence_notification_user_state.organization_id
    )
    and exists (
      select 1 from public.intelligence_notifications n
      where n.id = intelligence_notification_user_state.notification_id
        and n.organization_id = intelligence_notification_user_state.organization_id
    )
  );

comment on table public.intelligence_notification_user_state is
  'Per-user notification dismissal and reminder state. Does not delete shared intelligence events.';
