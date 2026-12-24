-- A rendering request can consume a short-lived token once, for one leased source.
create table public.rm_render_tickets (
 digest bytea primary key,
 monitor_id uuid not null references public.rm_monitors(id) on delete cascade,
 lease uuid not null,
 expires_at timestamptz not null default now()+interval '90 seconds',
 unique(monitor_id,lease)
);
alter table public.rm_render_tickets enable row level security;
revoke all on public.rm_render_tickets from public,anon,authenticated;
grant select,insert,delete on public.rm_render_tickets to service_role;
create function public.rm_render_issue(job uuid,run_id uuid) returns text
language plpgsql set search_path='' as $$
declare token text:=encode(extensions.gen_random_bytes(32),'hex');
begin
 delete from public.rm_render_tickets where expires_at<=now();
 insert into public.rm_render_tickets(digest,monitor_id,lease)
 select extensions.digest(token,'sha256'),id,lease from public.rm_monitors
 where id=job and lease=run_id and enabled;
 if not found then return null; end if;
 return token;
end $$;
create function public.rm_render_consume(ticket text) returns text
language sql security definer set search_path='' as $$
 delete from public.rm_render_tickets t using public.rm_monitors m
 where length(ticket)=64 and t.digest=extensions.digest(ticket,'sha256')
 and t.expires_at>now() and m.id=t.monitor_id and m.lease=t.lease and m.enabled
 returning m.url
$$;
revoke all on function public.rm_render_issue(uuid,uuid),public.rm_render_consume(text) from public,anon,authenticated;
grant execute on function public.rm_render_issue(uuid,uuid) to service_role;
grant execute on function public.rm_render_consume(text) to anon;

alter table public.rm_monitors add column read_method text, add column static_issue text;
create function public.rm_monitor_record(job uuid,lease uuid,result jsonb) returns boolean
language plpgsql set search_path='' as $$
begin
 if not public.rm_monitor_finish(job,lease,result) then return false; end if;
 update public.rm_monitors set read_method=result->>'method',static_issue=result->>'staticIssue' where id=job;
 return true;
end $$;
revoke all on function public.rm_monitor_record(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.rm_monitor_record(uuid,uuid,jsonb) to service_role;
create or replace function app_private.rm_dispatch_monitor() returns bigint language plpgsql set search_path='' as $$
declare ticket text:=encode(extensions.gen_random_bytes(32),'hex');
begin
 delete from public.rm_monitor_tickets where expires_at<=now();
 if not exists(select from public.rm_monitors where enabled and next_run<=now()) then return null; end if;
 insert into public.rm_monitor_tickets values(extensions.digest(ticket,'sha256'),now()+interval '2 minutes');
 return net.http_post(url:='https://sfdggtcyzqmksgilzyea.supabase.co/functions/v1/aspire-monitor',
 headers:=jsonb_build_object('Content-Type','application/json','x-monitor-ticket',ticket),
 body:='{}'::jsonb,timeout_milliseconds:=115000);
end $$;
