-- Allow Lifestyle workspace creation before the authorized CEO identity is known.
-- CEO email and token are optional together; claim can be issued later from Super Admin.
CREATE OR REPLACE FUNCTION app_private.platform_provision_lifestyle_workspace(p_name text, p_slug text, p_claim_email text, p_claim_token text, p_region text DEFAULT 'Global'::text, p_timezone text DEFAULT 'Asia/Kolkata'::text, p_validity_days integer DEFAULT 30, p_actor_email text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_org_id uuid;
  v_deployment_id uuid;
  v_ceo_role_id uuid;
  v_email text := nullif(lower(trim(coalesce(p_claim_email,''))),'');
  v_slug text := lower(trim(coalesce(p_slug,'')));
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'Platform provisioning requires the server-side service role.' using errcode='42501';
  end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(trim(p_name)) > 120 then
    raise exception 'Company name must contain between 2 and 120 characters.' using errcode='22023';
  end if;
  if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_slug) > 80 then
    raise exception 'Workspace slug must use lowercase letters, numbers and single hyphens.' using errcode='22023';
  end if;
  if (v_email is null) <> (p_claim_token is null) then
    raise exception 'CEO email and claim token must be provided together.' using errcode='22023';
  end if;
  if v_email is not null and v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\\.[^[:space:]@]+$' then
    raise exception 'A valid authorized CEO work email is required.' using errcode='22023';
  end if;
  if v_email is not null and length(v_email) > 254 then
    raise exception 'Authorized CEO email is too long.' using errcode='22023';
  end if;
  if p_claim_token is not null and p_claim_token !~ '^[a-f0-9]{64}$' then
    raise exception 'Claim token must be a 64-character hexadecimal value.' using errcode='22023';
  end if;
  if length(trim(coalesce(p_timezone,''))) = 0 or length(p_timezone) > 80 then
    raise exception 'A valid workspace timezone is required.' using errcode='22023';
  end if;
  if length(trim(coalesce(p_region,''))) = 0 or length(p_region) > 80 then
    raise exception 'A valid workspace region is required.' using errcode='22023';
  end if;

  select id into v_deployment_id
  from app_private.deployment_instances
  where deployment_key='shared-default' and status='active'
  limit 1;
  if v_deployment_id is null then
    raise exception 'Shared Lifestyle deployment is not configured.' using errcode='55000';
  end if;

  insert into public.organizations (
    name, slug, status, plan, hosting_mode, deployment_instance_id,
    industry, timezone, region, created_by, ceo_user_id,
    onboarding_status, settings
  ) values (
    trim(p_name), v_slug, 'active', 'enterprise_onboarding', 'shared',
    v_deployment_id, 'lifestyle_concierge', trim(p_timezone),
    trim(p_region), null, null, 'pending_ceo_claim', '{}'::jsonb
  ) returning id into v_org_id;

  insert into public.workspace_roles (
    organization_id, code, name, description, hierarchy_level, is_executive, is_system
  )
  select v_org_id, code, name, description, hierarchy_level, is_executive, true
  from public.role_templates;

  select id into v_ceo_role_id
  from public.workspace_roles
  where organization_id=v_org_id and code='ceo';
  if v_ceo_role_id is null then
    raise exception 'CEO role template is missing.' using errcode='55000';
  end if;

  insert into public.workspace_role_permissions (
    organization_id, role_id, permission_code, granted
  )
  select v_org_id, wr.id, t.permission_code, true
  from public.workspace_roles wr
  join public.role_permission_templates t on t.role_code=wr.code
  where wr.organization_id=v_org_id
  on conflict do nothing;

  insert into public.role_delegation_rules (
    organization_id, grantor_role_id, target_role_id,
    can_invite, can_assign, can_manage
  )
  select v_org_id, grantor.id, target.id,
         t.can_invite, t.can_assign, t.can_manage
  from public.role_delegation_templates t
  join public.workspace_roles grantor
    on grantor.organization_id=v_org_id and grantor.code=t.grantor_role_code
  join public.workspace_roles target
    on target.organization_id=v_org_id and target.code=t.target_role_code
  on conflict do nothing;

  insert into public.workspace_pillars (organization_id, pillar_id, enabled)
  select v_org_id, id, true
  from public.pillars
  where is_active=true
  on conflict do nothing;

  insert into public.workspace_settings (organization_id)
  values (v_org_id)
  on conflict do nothing;

  insert into public.workspace_role_preferences (
    organization_id, role_id, theme, priority_settings,
    dashboard_settings, notification_settings, filter_settings,
    default_date_window, locale
  )
  select v_org_id, wr.id, t.theme, t.priority_settings,
         t.dashboard_settings, t.notification_settings, t.filter_settings,
         t.default_date_window, t.locale
  from public.workspace_roles wr
  join public.role_preference_templates t on t.role_code=wr.code
  where wr.organization_id=v_org_id
  on conflict do nothing;

  if v_email is not null then
    insert into app_private.workspace_provisioning_claims (
      organization_id, token_hash, claim_email, expires_at, issued_by_email
    ) values (
      v_org_id,
      extensions.digest(convert_to(p_claim_token,'UTF8'),'sha256'),
      v_email,
      now() + make_interval(days => greatest(1, least(coalesce(p_validity_days,30),30))),
      nullif(lower(trim(coalesce(p_actor_email,''))),'')
    );
  end if;

  insert into public.audit_events (
    organization_id, actor_user_id, event_type, entity_table, entity_id, summary, details
  ) values (
    v_org_id,
    null,
    'workspace.platform_provisioned',
    'organizations',
    v_org_id::text,
    'Workspace pre-provisioned by the Rivalmap platform administrator. Awaiting the authorized CEO claim.',
    jsonb_build_object(
      'source','rivalmap_super_admin',
      'platform_actor_email',nullif(lower(trim(coalesce(p_actor_email,''))),''),
      'claim_email',v_email,
      'claim_code_issued',v_email is not null,
      'hosting_mode','shared',
      'onboarding_status','pending_ceo_claim'
    )
  );

  return v_org_id;
end;
$function$
;
notify pgrst, 'reload schema';
