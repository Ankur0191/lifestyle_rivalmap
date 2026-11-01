-- Reclassify legacy pillar labels only inside the Aspire Lifestyles workspace.
-- Other customer workspaces are deliberately left untouched.

update public.intelligence_notifications n
set pillar = 'service'
from public.organizations o
where n.organization_id = o.id
  and o.slug = 'aspire-lifestyles'
  and n.pillar = 'industrial';

-- Create live workspace notifications when a competitive development is ingested.
-- New alerts are classified for a concierge, loyalty, travel and lifestyle provider context.
-- Existing notification history is not replayed.

create or replace function public.notify_on_development_insert()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  source_text text;
  normalized_company_key text;
  notification_pillar text;
begin
  source_text := lower(concat_ws(' ', new.category, new.event_type, new.title, new.summary));
  normalized_company_key := lower(
    regexp_replace(trim(coalesce(new.company_name, '')), '[^a-zA-Z0-9]+', '-', 'g')
  );

  if source_text ~ '(digital|technology|software|cyber|artificial intelligence|automation|cloud|saas|mobile app|platform)' then
    notification_pillar := 'digital';
  elsif source_text ~ '(concierge|lifestyle|travel|loyalty|member(ship)?|experience|hospitality|cardholder|premium|benefit|reward|partnership|wellness|dining|booking|fulfilment|fulfillment|customer service|personalisation|personalization|travel management)' then
    notification_pillar := 'service';
  else
    notification_pillar := 'operational';
  end if;

  insert into public.intelligence_notifications (
    organization_id,
    competitor_id,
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
  select
    c.organization_id,
    c.id,
    notification_pillar,
    'competitive_development',
    new.title,
    nullif(new.summary, ''),
    nullif(new.source_url, ''),
    'development',
    new.id,
    'new',
    true,
    null,
    jsonb_build_object(
      'company_name', new.company_name,
      'company_id', new.company_id,
      'category', new.category,
      'source_title', new.source_title,
      'source_engine', new.source_engine,
      'published_at', new.published_at,
      'geography', new.geography,
      'business_line', new.business_line
    )
  from public.competitors as c
  where c.is_tracked is true
    and (
      lower(trim(coalesce(c.external_id, ''))) = lower(trim(coalesce(new.company_id, '')))
      or lower(trim(coalesce(c.slug, ''))) = normalized_company_key
      or lower(regexp_replace(trim(coalesce(c.name, '')), '[^a-zA-Z0-9]+', '-', 'g')) = normalized_company_key
    )
    and not exists (
      select 1
      from public.intelligence_notifications as existing
      where existing.organization_id = c.organization_id
        and existing.competitor_id = c.id
        and existing.entity_type = 'development'
        and existing.entity_id = new.id
    );

  return new;
end;
$$;

drop trigger if exists developments_notify_tracked_competitors on public.developments;

create trigger developments_notify_tracked_competitors
after insert on public.developments
for each row
execute function public.notify_on_development_insert();
