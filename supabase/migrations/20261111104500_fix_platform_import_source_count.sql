-- Phase 4(ii): transactional platform-admin intelligence injection.
-- This RPC is intentionally service-role-only. The Super Admin app resolves
-- customer workspaces through the Control Plane and calls it server-side.
-- It does not impersonate a Lifestyle Auth user or set tenant created_by IDs.

create or replace function public.platform_import_intelligence_batch(
  p_organization_id uuid,
  p_pillar_id uuid,
  p_records jsonb,
  p_actor_user_id text,
  p_actor_email text
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $function$
declare
  v_record jsonb;
  v_source jsonb;
  v_organization_exists boolean;
  v_pillar_code text;
  v_run_id uuid;
  v_item_id uuid;
  v_source_id uuid;
  v_source_name text;
  v_source_url text;
  v_normalized_url text;
  v_source_type text;
  v_trust_level text;
  v_source_title text;
  v_record_key text;
  v_title text;
  v_summary text;
  v_severity text;
  v_item_type text;
  v_confidence numeric;
  v_created_count integer := 0;
  v_duplicate_count integer := 0;
  v_sources_created_count integer := 0;
  v_item_ids uuid[] := array[]::uuid[];
  v_seen_sources jsonb := '{}'::jsonb;
  v_index integer := 0;
  v_count integer;
  v_metadata jsonb;
  v_competitor_id uuid;
  v_existing_source_id uuid;
begin
  if p_organization_id is null or p_pillar_id is null then
    raise exception using errcode = '22023', message = 'A workspace and pillar are required.';
  end if;

  if jsonb_typeof(p_records) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Records must be provided as a JSON array.';
  end if;

  v_count := jsonb_array_length(p_records);
  if v_count < 1 or v_count > 500 then
    raise exception using errcode = '22023', message = 'A batch must contain between 1 and 500 records.';
  end if;

  if coalesce(length(trim(p_actor_email)), 0) = 0 or length(p_actor_email) > 254 then
    raise exception using errcode = '22023', message = 'The platform administrator email is required for the import audit trail.';
  end if;

  select true into v_organization_exists
  from public.organizations
  where id = p_organization_id and status = 'active';

  if not coalesce(v_organization_exists, false) then
    raise exception using errcode = '23503', message = 'The selected customer workspace does not exist or is not active.';
  end if;

  select p.code into v_pillar_code
  from public.pillars p
  join public.workspace_pillars wp on wp.pillar_id = p.id
  where p.id = p_pillar_id
    and p.is_active = true
    and wp.organization_id = p_organization_id
    and wp.enabled = true;

  if v_pillar_code is null then
    raise exception using errcode = '23503', message = 'The selected pillar is not active and enabled for this workspace.';
  end if;

  -- Validate the whole payload before performing any writes. The transaction
  -- is all-or-nothing: a malformed record never leaves a partially imported batch.
  for v_record in select value from jsonb_array_elements(p_records)
  loop
    v_index := v_index + 1;

    if jsonb_typeof(v_record) is distinct from 'object' then
      raise exception using errcode = '22023', message = format('Record %s must be a JSON object.', v_index);
    end if;

    v_title := trim(coalesce(v_record->>'title', ''));
    v_record_key := trim(coalesce(v_record->>'record_key', ''));

    if v_title = '' or length(v_title) > 500 then
      raise exception using errcode = '22023', message = format('Record %s needs a title of 1–500 characters.', v_index);
    end if;

    if v_record_key = '' or length(v_record_key) > 255 then
      raise exception using errcode = '22023', message = format('Record %s has an invalid idempotency key.', v_index);
    end if;

    if length(coalesce(v_record->>'summary', '')) > 12000 then
      raise exception using errcode = '22023', message = format('Record %s summary exceeds 12,000 characters.', v_index);
    end if;

    v_severity := coalesce(nullif(lower(trim(v_record->>'severity')), ''), 'normal');
    if v_severity not in ('info', 'normal', 'high', 'critical') then
      raise exception using errcode = '22023', message = format('Record %s has an invalid severity.', v_index);
    end if;

    v_item_type := coalesce(nullif(trim(v_record->>'item_type'), ''), 'signal');
    if length(v_item_type) > 80 then
      raise exception using errcode = '22023', message = format('Record %s has an invalid record type.', v_index);
    end if;

    if nullif(v_record->>'confidence', '') is not null then
      begin
        v_confidence := (v_record->>'confidence')::numeric;
      exception when others then
        raise exception using errcode = '22023', message = format('Record %s confidence must be a number from 0 to 1.', v_index);
      end;
      if v_confidence < 0 or v_confidence > 1 then
        raise exception using errcode = '22023', message = format('Record %s confidence must be between 0 and 1.', v_index);
      end if;
    end if;

    if nullif(v_record->>'competitor_id', '') is not null then
      begin
        v_competitor_id := (v_record->>'competitor_id')::uuid;
      exception when others then
        raise exception using errcode = '22023', message = format('Record %s has an invalid competitor ID.', v_index);
      end;
      perform 1 from public.competitors
      where id = v_competitor_id and organization_id = p_organization_id;
      if not found then
        raise exception using errcode = '23503', message = format('Record %s competitor does not belong to the selected workspace.', v_index);
      end if;
    end if;

    if jsonb_typeof(v_record->'source') = 'object' then
      v_source := v_record->'source';
      if nullif(trim(v_source->>'id'), '') is not null then
        begin
          v_existing_source_id := (v_source->>'id')::uuid;
        exception when others then
          raise exception using errcode = '22023', message = format('Record %s has an invalid source ID.', v_index);
        end;
        perform 1 from public.intelligence_sources
        where id = v_existing_source_id and organization_id = p_organization_id;
        if not found then
          raise exception using errcode = '23503', message = format('Record %s source does not belong to the selected workspace.', v_index);
        end if;
      else
        v_source_name := trim(coalesce(v_source->>'name', ''));
        v_source_url := nullif(trim(v_source->>'url'), '');
        v_source_type := coalesce(nullif(trim(v_source->>'type'), ''), 'manual');
        v_trust_level := coalesce(nullif(trim(v_source->>'trust_level'), ''), 'unrated');

        if v_source_name = '' then
          raise exception using errcode = '22023', message = format('Record %s source needs a name.', v_index);
        end if;
        if v_source_url is not null and v_source_url !~* '^https?://' then
          raise exception using errcode = '22023', message = format('Record %s source URL must use http or https.', v_index);
        end if;
        if v_source_type not in ('web', 'press_release', 'annual_report', 'regulatory', 'news', 'social', 'jobs', 'filing', 'api', 'manual', 'other') then
          raise exception using errcode = '22023', message = format('Record %s source type is invalid.', v_index);
        end if;
        if v_trust_level not in ('unrated', 'low', 'medium', 'high', 'primary') then
          raise exception using errcode = '22023', message = format('Record %s source trust level is invalid.', v_index);
        end if;
      end if;
    elsif nullif(trim(v_record->>'source_id'), '') is not null then
      begin
        v_existing_source_id := (v_record->>'source_id')::uuid;
      exception when others then
        raise exception using errcode = '22023', message = format('Record %s has an invalid source ID.', v_index);
      end;
      perform 1 from public.intelligence_sources
      where id = v_existing_source_id and organization_id = p_organization_id;
      if not found then
        raise exception using errcode = '23503', message = format('Record %s source does not belong to the selected workspace.', v_index);
      end if;
    end if;

    -- Force verification to remain unverified in Phase 4(ii). Editorial
    -- verification is a separate, permissioned lifecycle phase.
    if coalesce(lower(v_record->>'verification_status'), 'unverified') not in ('', 'unverified') then
      raise exception using errcode = '42501', message = format('Record %s cannot set verification status during injection.', v_index);
    end if;
  end loop;

  insert into public.ingestion_runs (
    organization_id,
    pillar_id,
    run_type,
    status,
    started_at,
    discovered_count,
    summary
  )
  values (
    p_organization_id,
    p_pillar_id,
    'manual',
    'running',
    clock_timestamp(),
    v_count,
    jsonb_build_object(
      'origin', 'platform_super_admin',
      'phase', '4(ii)',
      'actor_user_id', p_actor_user_id,
      'actor_email', lower(trim(p_actor_email)),
      'import_mode', 'manual_or_bulk',
      'verification_status', 'unverified'
    )
  )
  returning id into v_run_id;

  for v_record in select value from jsonb_array_elements(p_records)
  loop
    v_record_key := trim(v_record->>'record_key');

    -- Idempotent import: duplicates are counted and skipped; existing items
    -- are never silently updated by an injection request.
    select id into v_item_id
    from public.intelligence_items
    where organization_id = p_organization_id and record_key = v_record_key
    limit 1;

    if v_item_id is not null then
      v_duplicate_count := v_duplicate_count + 1;
      v_item_id := null;
      continue;
    end if;

    v_source_id := null;
    v_source_name := null;
    v_source_url := null;
    v_source_title := null;
    v_source_type := 'manual';
    v_trust_level := 'unrated';

    if jsonb_typeof(v_record->'source') = 'object' then
      v_source := v_record->'source';
      if nullif(trim(v_source->>'id'), '') is not null then
        v_source_id := (v_source->>'id')::uuid;
        select source_name,source_url
          into v_source_name,v_source_url
        from public.intelligence_sources
        where id = v_source_id and organization_id = p_organization_id;
      else
        v_source_name := trim(v_source->>'name');
        v_source_url := nullif(trim(v_source->>'url'), '');
        v_source_type := coalesce(nullif(trim(v_source->>'type'), ''), 'manual');
        v_trust_level := coalesce(nullif(trim(v_source->>'trust_level'), ''), 'unrated');
      end if;
    elsif nullif(trim(v_record->>'source_id'), '') is not null then
      v_source_id := (v_record->>'source_id')::uuid;
      select source_name,source_url
        into v_source_name,v_source_url
      from public.intelligence_sources
      where id = v_source_id and organization_id = p_organization_id;
    end if;

    if v_source_id is null and v_source_name is not null then
      v_normalized_url := null;
      if v_source_url is not null then
        v_normalized_url := lower(regexp_replace(regexp_replace(v_source_url, '#.*$', ''), '/+$', ''));
      end if;

      if v_normalized_url is not null then
        v_source_id := (v_seen_sources->>v_normalized_url)::uuid;
        if v_source_id is null then
          select id into v_source_id
          from public.intelligence_sources
          where organization_id = p_organization_id and normalized_url = v_normalized_url
          order by created_at asc
          limit 1;
        end if;
      end if;

      if v_source_id is null then
        insert into public.intelligence_sources (
          organization_id,
          pillar_id,
          competitor_id,
          source_name,
          source_url,
          normalized_url,
          source_type,
          trust_level,
          monitoring_enabled,
          refresh_interval_minutes,
          configuration
        )
        values (
          p_organization_id,
          p_pillar_id,
          nullif(v_record->>'competitor_id', '')::uuid,
          v_source_name,
          v_source_url,
          v_normalized_url,
          v_source_type,
          v_trust_level,
          false,
          1440,
          jsonb_build_object(
            'origin', 'platform_super_admin',
            'phase', '4(ii)',
            'actor_email', lower(trim(p_actor_email)),
            'monitoring_enabled_by_default', false
          )
        )
        returning id into v_source_id;
        v_sources_created_count := v_sources_created_count + 1;
      end if;

      if v_normalized_url is not null then
        v_seen_sources := v_seen_sources || jsonb_build_object(v_normalized_url, v_source_id::text);
      end if;
    end if;

    v_source_title := coalesce(
      nullif(trim(v_record->>'source_title'), ''),
      v_source_name
    );

    v_metadata := case
      when jsonb_typeof(v_record->'metadata') = 'object' then v_record->'metadata'
      else '{}'::jsonb
    end;

    insert into public.intelligence_items (
      organization_id,
      pillar_id,
      competitor_id,
      source_id,
      ingestion_run_id,
      record_key,
      title,
      summary,
      item_type,
      category,
      severity,
      confidence,
      verification_status,
      source_title,
      source_url,
      source_published_at,
      detected_at,
      event_date,
      geography,
      business_line,
      function_area,
      why_it_matters,
      implication,
      recommended_action,
      metadata
    )
    values (
      p_organization_id,
      p_pillar_id,
      nullif(v_record->>'competitor_id', '')::uuid,
      v_source_id,
      v_run_id,
      v_record_key,
      trim(v_record->>'title'),
      nullif(trim(coalesce(v_record->>'summary', '')), ''),
      coalesce(nullif(trim(v_record->>'item_type'), ''), 'signal'),
      nullif(trim(coalesce(v_record->>'category', '')), ''),
      coalesce(nullif(lower(trim(v_record->>'severity')), ''), 'normal'),
      nullif(v_record->>'confidence', '')::numeric,
      'unverified',
      coalesce(v_source_title, nullif(trim(v_record->>'source_title'), '')),
      coalesce(v_source_url, nullif(trim(v_record->>'source_url'), '')),
      nullif(v_record->>'source_published_at', '')::timestamptz,
      clock_timestamp(),
      nullif(v_record->>'event_date', '')::date,
      nullif(trim(coalesce(v_record->>'geography', '')), ''),
      nullif(trim(coalesce(v_record->>'business_line', '')), ''),
      nullif(trim(coalesce(v_record->>'function_area', '')), ''),
      nullif(trim(coalesce(v_record->>'why_it_matters', '')), ''),
      nullif(trim(coalesce(v_record->>'implication', '')), ''),
      nullif(trim(coalesce(v_record->>'recommended_action', '')), ''),
      v_metadata || jsonb_build_object(
        'origin', 'platform_super_admin',
        'phase', '4(ii)',
        'actor_email', lower(trim(p_actor_email)),
        'verification_status_locked', true
      )
    )
    on conflict (organization_id, record_key) do nothing
    returning id into v_item_id;

    if v_item_id is null then
      v_duplicate_count := v_duplicate_count + 1;
      continue;
    end if;

    v_created_count := v_created_count + 1;
    v_item_ids := array_append(v_item_ids, v_item_id);

    if v_source_id is not null then
      insert into public.intelligence_evidence (
        organization_id,
        intelligence_item_id,
        source_id,
        evidence_type,
        excerpt,
        confidence,
        source_url,
        source_locator,
        extracted_at
      )
      values (
        p_organization_id,
        v_item_id,
        v_source_id,
        case when coalesce(v_record->>'summary', '') <> '' then 'excerpt' else 'manual_note' end,
        coalesce(nullif(trim(v_record->>'summary'), ''), trim(v_record->>'title')),
        nullif(v_record->>'confidence', '')::numeric,
        coalesce(v_source_url, nullif(trim(v_record->>'source_url'), '')),
        'platform-admin-import',
        clock_timestamp()
      );
    elsif coalesce(nullif(trim(v_record->>'summary'), ''), '') <> '' then
      insert into public.intelligence_evidence (
        organization_id,
        intelligence_item_id,
        evidence_type,
        excerpt,
        source_locator,
        extracted_at
      )
      values (
        p_organization_id,
        v_item_id,
        'manual_note',
        trim(v_record->>'summary'),
        'platform-admin-import',
        clock_timestamp()
      );
    end if;
  end loop;

  update public.ingestion_runs
  set status = 'succeeded',
      finished_at = clock_timestamp(),
      created_count = v_created_count,
      duplicate_count = v_duplicate_count,
      error_count = 0,
      summary = summary || jsonb_build_object(
        'created_count', v_created_count,
        'duplicate_count', v_duplicate_count,
        'item_ids', to_jsonb(v_item_ids),
        'sources_created_count', v_sources_created_count
      )
  where id = v_run_id and organization_id = p_organization_id;

  return jsonb_build_object(
    'run_id', v_run_id,
    'organization_id', p_organization_id,
    'pillar_id', p_pillar_id,
    'discovered_count', v_count,
    'created_count', v_created_count,
    'duplicate_count', v_duplicate_count,
    'item_ids', to_jsonb(v_item_ids),
    'status', 'succeeded'
  );
end;
$function$;

revoke all on function public.platform_import_intelligence_batch(uuid, uuid, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.platform_import_intelligence_batch(uuid, uuid, jsonb, text, text) to service_role;
