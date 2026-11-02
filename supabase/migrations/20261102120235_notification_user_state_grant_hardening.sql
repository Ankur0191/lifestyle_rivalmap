-- Restrict personal notification-state access to the operations used by the inbox.
-- The Data API only needs SELECT, INSERT and UPDATE; no client-side DELETE or TRUNCATE.
revoke all on table public.notification_user_state from anon, public, authenticated;
grant select, insert, update on table public.notification_user_state to authenticated;