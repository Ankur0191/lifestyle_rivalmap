-- Phase 2: server-only platform provisioning and email-bound CEO claims.
-- Apply ONLY to the Lifestyle Rivalmap database.

alter table app_private.workspace_provisioning_claims
  add column if not exists claim_email text,
  add column if not exists revoked_at timestamptz,
  add column if not exists issued_by_email text;

create index if not exists workspace_provisioning_claims_expiry_idx
  on app_private.workspace_provisioning_claims(expires_at)
  where claimed_at is null and revoked_at is null;

create or replace function app_private.platform_provision_lifestyle_workspace(
  p_name text, p_slug text, p_claim_email text, p_claim_token text,
  p_region text default 'Global', p_timezone text default 'Asia/Kolkata',
  p_validity_days integer default 30, p_actor_email text default null
) returns uuid
language plpgsql security definer set search_path=''
as $$
declare
  v_org uuid;
  v_deployment uuid;
  v_email text := lower(trim(coalesce(p_claim_email,'')));
  v_slug text := lower(trim(coalesce(p_slug,'')));
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'Server-side service role required.' using errcode='42501';
  end if;
  if length(trim(coalesce(p_name,''))) not between 2 and 120 then
    raise exception 'Company name must contain 2 to 120 characters.' using errcode='22023';
  end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug)>80 then
    raise exception 'Invalid workspace slug.' using errcode='22023';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or length(v_email)>254 then
    raise exception 'A valid CEO work email is required.' using errcode='22023';
  end if;
  if p_claim_token !~ '^[a-f0-9]{64}$' then
    raise exception 'Claim token must be 64 hexadecimal characters.' using errcode='22023';
  end if;
  if length(trim(coalesce(p_region,'')))=0 or length(p_region)>80
     or length(trim(coalesce(p_timezone,'')))=0 or length(p_timezone)>80 then
    raise exception 'Region and timezone are required.' using errcode='22023';
  end if;

  select id into v_deployment from app_private.deployment_instances
  where deployment_key='shared-default' and status='active' limit 1;
  if v_deployment is null then
    raise exception 'Shared Lifestyle deployment is not configured.' using errcode='55000';
  end if;

  insert into public.organizations(
    name,slug,status,plan,hosting_mode,deployment_instance_id,industry,
    timezone,region,created_by,ceo_user_id,onboarding_status,settings
  ) values(
    trim(p_name),v_slug,'active','enterprise_onboarding','shared',
    v_deployment,'lifestyle_concierge',trim(p_timezone),trim(p_region),
    null,null,'pending_ceo_claim','{}'::jsonb
  ) returning id into v_org;

  insert into public.workspace_roles(
    organization_id,code,name,description,hierarchy_level,is_executive,is_system
  )
  select v_org,code,name,description,hierarchy_level,is_executive,true
  from public.role_templates;

  if not exists(select 1 from public.workspace_roles where organization_id=v_org and code='ceo') then
    raise exception 'CEO role template is missing.' using errcode='55000';
  end if;

  insert into public.workspace_role_permissions(organization_id,role_id,permission_code,granted)
  select v_org,wr.id,t.permission_code,true
  from public.workspace_roles wr join public.role_permission_templates t on t.role_code=wr.code
  where wr.organization_id=v_org on conflict do nothing;

  insert into public.role_delegation_rules(
    organization_id,grantor_role_id,target_role_id,can_invite,can_assign,can_manage
  )
  select v_org,g.id,tgt.id,t.can_invite,t.can_assign,t.can_manage
  from public.role_delegation_templates t
  join public.workspace_roles g on g.organization_id=v_org and g.code=t.grantor_role_code
  join public.workspace_roles tgt on tgt.organization_id=v_org and tgt.code=t.target_role_code
  on conflict do nothing;

  insert into public.workspace_pillars(organization_id,pillar_id,enabled)
  select v_org,id,true from public.pillars where is_active=true on conflict do nothing;

  insert into public.workspace_settings(organization_id) values(v_org) on conflict do nothing;

  insert into public.workspace_role_preferences(
    organization_id,role_id,theme,priority_settings,dashboard_settings,
    notification_settings,filter_settings,default_date_window,locale
  )
  select v_org,wr.id,t.theme,t.priority_settings,t.dashboard_settings,
         t.notification_settings,t.filter_settings,t.default_date_window,t.locale
  from public.workspace_roles wr
  join public.role_preference_templates t on t.role_code=wr.code
  where wr.organization_id=v_org on conflict do nothing;

  insert into app_private.workspace_provisioning_claims(
    organization_id,token_hash,claim_email,expires_at,issued_by_email
  ) values(
    v_org,extensions.digest(convert_to(p_claim_token,'UTF8'),'sha256'),v_email,
    now()+make_interval(days=>greatest(1,least(coalesce(p_validity_days,30),30))),
    nullif(lower(trim(coalesce(p_actor_email,''))),'')
  );

  insert into public.audit_events(
    organization_id,actor_user_id,event_type,entity_table,entity_id,summary,details
  ) values(
    v_org,null,'workspace.platform_provisioned','organizations',v_org::text,
    'Workspace pre-provisioned by the Rivalmap platform administrator; awaiting CEO claim.',
    jsonb_build_object('source','rivalmap_super_admin',
      'platform_actor_email',nullif(lower(trim(coalesce(p_actor_email,''))),''),
      'claim_email',v_email,'hosting_mode','shared','onboarding_status','pending_ceo_claim')
  );
  return v_org;
end;
$$;

create or replace function app_private.platform_issue_workspace_claim(
  p_organization_id uuid,p_claim_email text,p_claim_token text,
  p_validity_days integer default 30,p_actor_email text default null
) returns timestamptz
language plpgsql security definer set search_path=''
as $$
declare
  v_org public.organizations%rowtype;
  v_email text := lower(trim(coalesce(p_claim_email,'')));
  v_expiry timestamptz;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'Server-side service role required.' using errcode='42501';
  end if;
  if p_claim_token !~ '^[a-f0-9]{64}$'
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or length(v_email)>254 then
    raise exception 'Valid CEO email and 64-character token are required.' using errcode='22023';
  end if;
  select * into v_org from public.organizations where id=p_organization_id for update;
  if not found or v_org.ceo_user_id is not null or v_org.onboarding_status<>'pending_ceo_claim' then
    raise exception 'Workspace is not awaiting a CEO claim.' using errcode='55000';
  end if;

  v_expiry:=now()+make_interval(days=>greatest(1,least(coalesce(p_validity_days,30),30)));
  insert into app_private.workspace_provisioning_claims(
    organization_id,token_hash,claim_email,expires_at,claimed_at,claimed_by,revoked_at,issued_by_email
  ) values(
    p_organization_id,extensions.digest(convert_to(p_claim_token,'UTF8'),'sha256'),
    v_email,v_expiry,null,null,null,nullif(lower(trim(coalesce(p_actor_email,''))),'')
  )
  on conflict(organization_id) do update set
    token_hash=excluded.token_hash,claim_email=excluded.claim_email,
    expires_at=excluded.expires_at,claimed_at=null,claimed_by=null,
    revoked_at=null,issued_by_email=excluded.issued_by_email,created_at=now();

  insert into public.audit_events(
    organization_id,actor_user_id,event_type,entity_table,entity_id,summary,details
  ) values(
    p_organization_id,null,'workspace.ceo_claim_issued','organizations',p_organization_id::text,
    'A new one-time CEO claim code was issued by the Rivalmap platform administrator.',
    jsonb_build_object('source','rivalmap_super_admin',
      'platform_actor_email',nullif(lower(trim(coalesce(p_actor_email,''))),''),
      'claim_email',v_email,'expires_at',v_expiry)
  );
  return v_expiry;
end;
$$;

create or replace function app_private.platform_revoke_workspace_claim(
  p_organization_id uuid,p_actor_email text default null
) returns boolean
language plpgsql security definer set search_path=''
as $$
declare
  v_org public.organizations%rowtype;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'Server-side service role required.' using errcode='42501';
  end if;
  select * into v_org from public.organizations where id=p_organization_id for update;
  if not found or v_org.ceo_user_id is not null then
    raise exception 'Workspace is not eligible for claim revocation.' using errcode='55000';
  end if;

  update app_private.workspace_provisioning_claims
  set revoked_at=now(),expires_at=least(expires_at,now()),
      token_hash=extensions.digest(extensions.gen_random_bytes(32),'sha256'),
      issued_by_email=nullif(lower(trim(coalesce(p_actor_email,''))),'')
  where organization_id=p_organization_id and claimed_at is null and revoked_at is null;
  if not found then raise exception 'No active CEO claim exists.' using errcode='P0002'; end if;

  insert into public.audit_events(
    organization_id,actor_user_id,event_type,entity_table,entity_id,summary,details
  ) values(
    p_organization_id,null,'workspace.ceo_claim_revoked','organizations',p_organization_id::text,
    'The pending CEO claim was revoked by the Rivalmap platform administrator.',
    jsonb_build_object('source','rivalmap_super_admin',
      'platform_actor_email',nullif(lower(trim(coalesce(p_actor_email,''))),''))
  );
  return true;
end;
$$;

revoke all on function app_private.platform_provision_lifestyle_workspace(text,text,text,text,text,text,integer,text) from public,anon,authenticated;
revoke all on function app_private.platform_issue_workspace_claim(uuid,text,text,integer,text) from public,anon,authenticated;
revoke all on function app_private.platform_revoke_workspace_claim(uuid,text) from public,anon,authenticated;
grant usage on schema app_private to service_role;
grant execute on function app_private.platform_provision_lifestyle_workspace(text,text,text,text,text,text,integer,text) to service_role;
grant execute on function app_private.platform_issue_workspace_claim(uuid,text,text,integer,text) to service_role;
grant execute on function app_private.platform_revoke_workspace_claim(uuid,text) to service_role;

create or replace function public.platform_provision_lifestyle_workspace(
  p_name text,p_slug text,p_claim_email text,p_claim_token text,
  p_region text default 'Global',p_timezone text default 'Asia/Kolkata',
  p_validity_days integer default 30,p_actor_email text default null
) returns uuid language sql set search_path=''
as $$ select app_private.platform_provision_lifestyle_workspace(
  p_name,p_slug,p_claim_email,p_claim_token,p_region,p_timezone,p_validity_days,p_actor_email
); $$;

create or replace function public.platform_issue_workspace_claim(
  p_organization_id uuid,p_claim_email text,p_claim_token text,
  p_validity_days integer default 30,p_actor_email text default null
) returns timestamptz language sql set search_path=''
as $$ select app_private.platform_issue_workspace_claim(
  p_organization_id,p_claim_email,p_claim_token,p_validity_days,p_actor_email
); $$;

create or replace function public.platform_revoke_workspace_claim(
  p_organization_id uuid,p_actor_email text default null
) returns boolean language sql set search_path=''
as $$ select app_private.platform_revoke_workspace_claim(p_organization_id,p_actor_email); $$;

revoke all on function public.platform_provision_lifestyle_workspace(text,text,text,text,text,text,integer,text) from public,anon,authenticated;
revoke all on function public.platform_issue_workspace_claim(uuid,text,text,integer,text) from public,anon,authenticated;
revoke all on function public.platform_revoke_workspace_claim(uuid,text) from public,anon,authenticated;
grant execute on function public.platform_provision_lifestyle_workspace(text,text,text,text,text,text,integer,text) to service_role;
grant execute on function public.platform_issue_workspace_claim(uuid,text,text,integer,text) to service_role;
grant execute on function public.platform_revoke_workspace_claim(uuid,text) to service_role;

create or replace function app_private.claim_provisioned_workspace(
  p_organization_id uuid,p_claim_token text
) returns uuid language plpgsql security definer set search_path=''
as $$
declare
  v_user_id uuid:=auth.uid();
  v_user_email text;
  v_org public.organizations%rowtype;
  v_claim app_private.workspace_provisioning_claims%rowtype;
  v_member_id uuid;
  v_ceo_role_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required.' using errcode='28000'; end if;
  if length(coalesce(p_claim_token,''))<64 then raise exception 'Invalid workspace claim token.' using errcode='22023'; end if;

  select lower(email) into v_user_email from auth.users
  where id=v_user_id and email_confirmed_at is not null;
  if v_user_email is null then raise exception 'A verified email address is required.' using errcode='28000'; end if;

  select * into v_org from public.organizations where id=p_organization_id for update;
  if not found or v_org.onboarding_status<>'pending_ceo_claim' or v_org.ceo_user_id is not null then
    raise exception 'Workspace is not awaiting a CEO claim.' using errcode='55000';
  end if;

  select * into v_claim from app_private.workspace_provisioning_claims
  where organization_id=p_organization_id for update;
  if not found or v_claim.claimed_at is not null or v_claim.revoked_at is not null
     or v_claim.expires_at<=now()
     or v_claim.token_hash<>extensions.digest(convert_to(p_claim_token,'UTF8'),'sha256') then
    raise exception 'Workspace claim is invalid, expired or already used.' using errcode='28000';
  end if;
  if v_claim.claim_email is not null and lower(v_claim.claim_email)<>v_user_email then
    raise exception 'Claim code was issued to a different verified email address.' using errcode='28000';
  end if;

  update app_private.workspace_provisioning_claims
  set claimed_at=now(),claimed_by=v_user_id,
      token_hash=extensions.digest(extensions.gen_random_bytes(32),'sha256')
  where id=v_claim.id;

  update public.organizations
  set ceo_user_id=v_user_id,created_by=v_user_id,status='active',
      onboarding_status='active',updated_at=now()
  where id=p_organization_id;

  select id into v_ceo_role_id from public.workspace_roles
  where organization_id=p_organization_id and code='ceo';
  if v_ceo_role_id is null then raise exception 'CEO role is not configured.' using errcode='55000'; end if;

  insert into public.organization_members(organization_id,user_id,status,title,joined_at)
  values(p_organization_id,v_user_id,'active','Chief Executive Officer',now())
  returning id into v_member_id;

  insert into public.member_role_assignments(organization_id,member_id,role_id,is_primary,assigned_by)
  values(p_organization_id,v_member_id,v_ceo_role_id,true,v_user_id);

  insert into public.member_pillar_access(organization_id,member_id,pillar_id,access_level,granted_by)
  select p_organization_id,v_member_id,p.id,t.access_level,v_user_id
  from public.role_pillar_templates t join public.pillars p on p.id=t.pillar_id
  where t.role_code='ceo' on conflict do nothing;

  insert into public.user_preferences(user_id,default_organization_id)
  values(v_user_id,p_organization_id)
  on conflict(user_id) do update set default_organization_id=excluded.default_organization_id;

  insert into public.audit_events(
    organization_id,actor_user_id,event_type,entity_table,entity_id,summary,details
  ) values(
    p_organization_id,v_user_id,'workspace.ceo_claimed','organizations',p_organization_id::text,
    'Workspace claimed; verified user assigned as CEO.',
    jsonb_build_object('claim_email',v_user_email)
  );
  return p_organization_id;
end;
$$;

revoke all on function app_private.claim_provisioned_workspace(uuid,text) from public,anon;
grant execute on function app_private.claim_provisioned_workspace(uuid,text) to authenticated,service_role;
notify pgrst,'reload schema';
