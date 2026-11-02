-- Workspace-scoped notifications for the normalized multi-tenant intelligence model.
-- All user-facing access is authenticated and RLS-protected. Service-role access is
-- retained only for trusted ingestion workers.

create table public.intelligence_notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  competitor_id uuid not null references public.competitors(id) on delete cascade,
  source_pillar_id uuid references public.pillars(id) on delete set null,
  pillar text not null check (pillar in ('digital', 'service', 'operational')),
  event_type text not null,
  title text not null,
  summary text,
  source_url text,
  entity_type text not null,
  entity_id uuid,
  label text not null default 'new' check (label in ('new', 'updated')),
  is_new boolean not null default true,
  read_at timestamptz,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint intelligence_notifications_id_organization_key unique (id, organization_id)
);

create index intelligence_notifications_workspace_feed_idx
  on public.intelligence_notifications (organization_id, pillar, created_at desc);

create index intelligence_notifications_workspace_unread_idx
  on public.intelligence_notifications (organization_id, pillar, created_at desc)
  where is_new = true;

create unique index intelligence_notifications_entity_dedupe_idx
  on public.intelligence_notifications (organization_id, competitor_id, entity_type, entity_id)
  where entity_id is not null;

alter table public.intelligence_notifications enable row level security;
revoke all on table public.intelligence_notifications from anon, public;
grant select, insert on table public.intelligence_notifications to authenticated;
grant update (is_new, read_at) on table public.intelligence_notifications to authenticated;
grant select, insert, update, delete on table public.intelligence_notifications to service_role;

drop policy if exists "Workspace members read permitted intelligence notifications" on public.intelligence_notifications;
create policy "Workspace members read permitted intelligence notifications"
  on public.intelligence_notifications
  for select to authenticated
  using (
    app_private.is_org_member(organization_id)
    and exists (
      select 1
      from public.competitors c
      where c.id = intelligence_notifications.competitor_id
        and c.organization_id = intelligence_notifications.organization_id
    )
    and (
      source_pillar_id is null
      or app_private.has_pillar_code_access(
        organization_id,
        (select p.code from public.pillars p where p.id = intelligence_notifications.source_pillar_id),
        'read'
      )
    )
  );

drop policy if exists "Pillar contributors create intelligence notifications" on public.intelligence_notifications;
create policy "Pillar contributors create intelligence notifications"
  on public.intelligence_notifications
  for insert to authenticated
  with check (
    app_private.is_org_member(organization_id)
    and source_pillar_id is not null
    and exists (
      select 1
      from public.competitors c
      where c.id = intelligence_notifications.competitor_id
        and c.organization_id = intelligence_notifications.organization_id
    )
    and app_private.has_pillar_code_access(
      organization_id,
      (select p.code from public.pillars p where p.id = intelligence_notifications.source_pillar_id),
      'contribute'
    )
  );

drop policy if exists "Workspace members mark permitted intelligence notifications read" on public.intelligence_notifications;
create policy "Workspace members mark permitted intelligence notifications read"
  on public.intelligence_notifications
  for update to authenticated
  using (
    app_private.is_org_member(organization_id)
    and (
      source_pillar_id is null
      or app_private.has_pillar_code_access(
        organization_id,
        (select p.code from public.pillars p where p.id = intelligence_notifications.source_pillar_id),
        'read'
      )
    )
  )
  with check (
    app_private.is_org_member(organization_id)
    and (
      source_pillar_id is null
      or app_private.has_pillar_code_access(
        organization_id,
        (select p.code from public.pillars p where p.id = intelligence_notifications.source_pillar_id),
        'read'
      )
    )
  );

-- Per-user dismissal/reminder state. Shared intelligence events remain immutable
-- except for the existing shared read marker above.
create table public.intelligence_notification_user_state (
  notification_id uuid not null,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  dismissed_at timestamptz,
  reminder_at timestamptz,
  reminder_fired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (notification_id, user_id),
  constraint intelligence_notification_user_state_notification_fk
    foreign key (notification_id, organization_id)
    references public.intelligence_notifications(id, organization_id)
    on delete cascade
);

create index intelligence_notification_user_state_reminders_idx
  on public.intelligence_notification_user_state (user_id, organization_id, reminder_at)
  where reminder_at is not null and reminder_fired_at is null;

create index intelligence_notification_user_state_dismissed_idx
  on public.intelligence_notification_user_state (user_id, organization_id, dismissed_at)
  where dismissed_at is not null;

alter table public.intelligence_notification_user_state enable row level security;
revoke all on table public.intelligence_notification_user_state from anon, public;
grant select, insert, update on table public.intelligence_notification_user_state to authenticated;
grant select, insert, update, delete on table public.intelligence_notification_user_state to service_role;

drop policy if exists "Users read their own notification state" on public.intelligence_notification_user_state;
create policy "Users read their own notification state"
  on public.intelligence_notification_user_state
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and app_private.is_org_member(organization_id)
    and exists (
      select 1
      from public.intelligence_notifications n
      where n.id = intelligence_notification_user_state.notification_id
        and n.organization_id = intelligence_notification_user_state.organization_id
    )
  );

drop policy if exists "Users create their own notification state" on public.intelligence_notification_user_state;
create policy "Users create their own notification state"
  on public.intelligence_notification_user_state
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and app_private.is_org_member(organization_id)
    and exists (
      select 1
      from public.intelligence_notifications n
      where n.id = intelligence_notification_user_state.notification_id
        and n.organization_id = intelligence_notification_user_state.organization_id
    )
  );

drop policy if exists "Users update their own notification state" on public.intelligence_notification_user_state;
create policy "Users update their own notification state"
  on public.intelligence_notification_user_state
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and app_private.is_org_member(organization_id)
    and exists (
      select 1
      from public.intelligence_notifications n
      where n.id = intelligence_notification_user_state.notification_id
        and n.organization_id = intelligence_notification_user_state.organization_id
    )
  )
  with check (
    user_id = (select auth.uid())
    and app_private.is_org_member(organization_id)
    and exists (
      select 1
      from public.intelligence_notifications n
      where n.id = intelligence_notification_user_state.notification_id
        and n.organization_id = intelligence_notification_user_state.organization_id
    )
  );

-- Emit notification events from the canonical intelligence_items table rather
-- than the removed legacy developments table.
create or replace function app_private.emit_workspace_intelligence_notification()
returns trigger
language plpgsql
set search_path = pg_catalog, public, app_private
as $function$
declare
  source_pillar_code text;
  display_pillar text;
begin
  if new.competitor_id is null then
    return new;
  end if;

  select p.code
    into source_pillar_code
  from public.pillars p
  where p.id = new.pillar_id
    and p.is_active = true;

  if source_pillar_code is null then
    return new;
  end if;

  display_pillar := case
    when source_pillar_code = 'digital-social-intelligence' then 'digital'
    when source_pillar_code in ('business-client-intelligence', 'consumer-sentiment', 'commercial-feedback') then 'service'
    else 'operational'
  end;

  insert into public.intelligence_notifications (
    organization_id,
    competitor_id,
    source_pillar_id,
    pillar,
    event_type,
    title,
    summary,
    source_url,
    entity_type,
    entity_id,
    label,
    is_new,
    read_at,
    payload
  )
  values (
    new.organization_id,
    new.competitor_id,
    new.pillar_id,
    display_pillar,
    new.item_type,
    new.title,
    new.summary,
    new.source_url,
    'intelligence_item',
    new.id,
    case when tg_op = 'INSERT' then 'new' else 'updated' end,
    true,
    null,
    jsonb_build_object(
      'category', new.category,
      'severity', new.severity,
      'confidence', new.confidence,
      'verification_status', new.verification_status,
      'geography', new.geography,
      'business_line', new.business_line,
      'function_area', new.function_area,
      'why_it_matters', new.why_it_matters,
      'implication', new.implication,
      'recommended_action', new.recommended_action,
      'metadata', new.metadata
    )
  )
  on conflict (organization_id, competitor_id, entity_type, entity_id)
    where entity_id is not null
  do update set
    source_pillar_id = excluded.source_pillar_id,
    pillar = excluded.pillar,
    event_type = excluded.event_type,
    title = excluded.title,
    summary = excluded.summary,
    source_url = excluded.source_url,
    label = 'updated',
    is_new = true,
    read_at = null,
    payload = excluded.payload;

  return new;
end;
$function$;

revoke all on function app_private.emit_workspace_intelligence_notification() from public, anon;
grant execute on function app_private.emit_workspace_intelligence_notification() to authenticated, service_role;

drop trigger if exists intelligence_items_notify_workspace on public.intelligence_items;
create trigger intelligence_items_notify_workspace
  after insert or update on public.intelligence_items
  for each row
  execute function app_private.emit_workspace_intelligence_notification();

do $publication$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'intelligence_notifications'
     ) then
    alter publication supabase_realtime add table public.intelligence_notifications;
  end if;
end;
$publication$;

comment on table public.intelligence_notifications is
  'Workspace-scoped alerts derived from normalized intelligence_items, with pillar-aware RLS.';
comment on table public.intelligence_notification_user_state is
  'Per-user reminder and dismissal state for shared intelligence notifications.';
