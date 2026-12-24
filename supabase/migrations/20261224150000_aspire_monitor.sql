create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create table public.rm_monitors (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id),
 label text not null, url text not null check(url like 'https://%'),
 depth integer not null default 0 check(depth between 0 and 2),
 enabled boolean not null default true, next_run timestamptz not null default now(),
 lease uuid, checked_at timestamptz, failure text, failures int not null default 0,
 fingerprint text, findings jsonb not null default '[]', unique(organization_id,url),
 unique(organization_id,id)
);
create index rm_monitors_due on public.rm_monitors(next_run) where enabled;
create table public.rm_monitor_versions (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null,
 monitor_id uuid not null, observed_at timestamptz not null default now(),
 fingerprint text not null, findings jsonb not null, delta jsonb not null,
 pdf boolean not null, baseline boolean not null, advice text, ai_failed boolean not null default false,
 foreign key (organization_id,monitor_id) references public.rm_monitors(organization_id,id)
);
create index rm_monitor_history on public.rm_monitor_versions(organization_id,monitor_id,observed_at desc);
create table public.rm_monitor_tickets (
 digest bytea primary key, expires_at timestamptz not null
);
alter table public.rm_monitors enable row level security;
alter table public.rm_monitor_versions enable row level security;
alter table public.rm_monitor_tickets enable row level security;
revoke all on public.rm_monitors,public.rm_monitor_versions,public.rm_monitor_tickets from public,anon,authenticated;
grant select (organization_id,id,label,url,checked_at,failure,enabled,next_run) on public.rm_monitors to authenticated;
grant select on public.rm_monitor_versions to authenticated;
grant select,insert,update,delete on public.rm_monitors,public.rm_monitor_versions,public.rm_monitor_tickets to service_role;
create policy read_monitors on public.rm_monitors for select to authenticated using
 (app_private.has_pillar_code_access(organization_id,'business-client-intelligence','read'));
create policy read_monitor_versions on public.rm_monitor_versions for select to authenticated using
 (app_private.has_pillar_code_access(organization_id,'business-client-intelligence','read'));

create function public.rm_monitor_claim(ticket text) returns jsonb language plpgsql set search_path='' as $$
declare rec public.rm_monitors;
begin
 delete from public.rm_monitor_tickets where digest=extensions.digest(ticket,'sha256') and expires_at>now();
 if not found then return null; end if;
 update public.rm_monitors set lease=gen_random_uuid(),next_run=now()+interval '10 minutes'
 where id=(select id from public.rm_monitors where enabled and next_run<=now()
 order by next_run,id limit 1 for update skip locked) returning * into rec;
 if not found then return null; end if;
 return to_jsonb(rec);
end $$;

create function public.rm_monitor_finish(job uuid,lease uuid,result jsonb) returns boolean language plpgsql set search_path='' as $$
declare rec public.rm_monitors; link jsonb; remaining int;
begin
 select * into rec from public.rm_monitors m where m.id=job and m.lease=$2 for update;
 if not found then return false; end if;
 if result ? 'failure' then
   update public.rm_monitors set checked_at=now(),failure=result->>'failure',failures=failures+1,
   next_run=now()+interval '6 hours'*least(8,failures+1),lease=null where id=job;
   return true;
 end if;
 if rec.fingerprint is distinct from result->>'fingerprint' then
   insert into public.rm_monitor_versions(organization_id,monitor_id,fingerprint,findings,delta,pdf,baseline,advice,ai_failed)
   values(rec.organization_id,job,result->>'fingerprint',result->'findings',result->'delta',
     (result->>'pdf')::boolean,rec.fingerprint is null,result->>'advice',coalesce((result->>'ai_failed')::boolean,false));
 end if;
 update public.rm_monitors set checked_at=now(),failure=null,failures=0,next_run=now()+interval '1 day',
   lease=null,fingerprint=result->>'fingerprint',findings=result->'findings' where id=job;
 select 60-count(*) into remaining from public.rm_monitors where organization_id=rec.organization_id;
 for link in select value from jsonb_array_elements(result->'links') loop
   exit when remaining<=0 or rec.depth>=2;
   if split_part(link->>'url','/',3)=split_part(rec.url,'/',3) then
     insert into public.rm_monitors(organization_id,label,url,depth)
       values(rec.organization_id,left(link->>'label',130),link->>'url',rec.depth+1)
       on conflict(organization_id,url) do nothing;
     if found then remaining:=remaining-1; end if;
   end if;
 end loop;
 return true;
end $$;
revoke all on function public.rm_monitor_claim(text),public.rm_monitor_finish(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.rm_monitor_claim(text),public.rm_monitor_finish(uuid,uuid,jsonb) to service_role;

-- Only aggregate public replies. Do not copy authors or send posts to the model.
create view public.rm_service_feedback with (security_invoker=true) as
with replies as (
 select organization_id,lower(post_text) body,published_at from public.social_posts
 where is_thread_reply and post_type='reply' and published_at between now()-interval '90 days' and now()
), tagged as (
 select distinct organization_id,body,topic,
 body ~ '\m(awful|terrible|slow|failed|bad|disappointing|useless|poor|cancelled|worst|no response|never replied|not helpful)\M' neg,
 body ~ '\m(great|excellent|helpful|love|amazing|fantastic|wonderful)\M' and body !~ '\m(not|never|no)\M' pos
 from replies cross join (values ('Dining','dining|restaurant|reservation'),('Airport','lounge|airport'),
 ('Support','customer service|customer support'),('Concierge','concierge')) t(topic,pattern)
 where body ~ pattern
)
select organization_id,topic,count(*) total,count(*) filter(where neg and not pos) negative,
 count(*) filter(where pos and not neg) positive,count(*) filter(where pos=neg) unclear
from tagged group by organization_id,topic;
revoke all on public.rm_service_feedback from public,anon;
grant select on public.rm_service_feedback to authenticated;

-- Internal scheduler. Short-lived, single-use tickets never enter source control.
create function app_private.rm_dispatch_monitor() returns bigint language plpgsql set search_path='' as $$
declare ticket text:=encode(extensions.gen_random_bytes(32),'hex');
begin
 delete from public.rm_monitor_tickets where expires_at<=now();
 if not exists(select from public.rm_monitors where enabled and next_run<=now()) then return null; end if;
 insert into public.rm_monitor_tickets values(extensions.digest(ticket,'sha256'),now()+interval '2 minutes');
 return net.http_post(url:='https://sfdggtcyzqmksgilzyea.supabase.co/functions/v1/aspire-monitor',
 headers:=jsonb_build_object('Content-Type','application/json','x-monitor-ticket',ticket),
 body:='{}'::jsonb,timeout_milliseconds:=55000);
end $$;
revoke all on function app_private.rm_dispatch_monitor() from public,anon,authenticated,service_role;

insert into public.rm_monitors(organization_id,label,url)
select o.id,s.label,s.url from public.organizations o cross join (values
 ('Mastercard · Concierge terms','https://concierge.mastercard.com/terms-of-use'),
 ('Standard Chartered · Singapore Priority Private','https://www.sc.com/content/dam/sc/sg/en/promotions/docs/sg-priority-private-final-tncs.pdf'),
 ('DTB Kenya · World Elite','https://dtbk.dtbafrica.com/index.php/news/dtb-launches-mastercard-world-elite-card-to-elevate-premium-banking-experiences'),
 ('HSBC UK · World Elite','https://www.hsbc.co.uk/credit-cards/compare/premier-world-elite-mastercard/'),
 ('American Express · US cards','https://www.americanexpress.com/us/credit-cards/')
) s(label,url) where o.id='a16128cf-ec00-41b6-a3cb-d6c1600ea356';
select cron.schedule('aspire-monitor','*/10 * * * *','select app_private.rm_dispatch_monitor()');
