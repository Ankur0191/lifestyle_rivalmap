-- Track read state per workspace member rather than mutating the shared
-- intelligence notification row for everyone.
alter table public.intelligence_notification_user_state
  add column if not exists read_at timestamptz;

create index if not exists intelligence_notification_user_state_unread_idx
  on public.intelligence_notification_user_state (organization_id, user_id, read_at)
  where read_at is null;

notify pgrst, 'reload schema';
