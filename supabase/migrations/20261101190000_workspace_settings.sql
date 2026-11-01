-- Workspace-level preferences for the Aspire Lifestyles Rivalmap workspace.
-- Settings are shared by all members; only owners and admins may change them.

create table if not exists public.workspace_settings (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  theme text not null default 'ocean'
    check (theme in ('ocean', 'sage', 'coral', 'violet')),
  service_lines jsonb not null default '["cardholder_concierge","luxury_lifestyle","travel_benefits","loyalty_rewards","employee_benefits","experiences_partnerships","digital_concierge"]'::jsonb,
  geographies jsonb not null default '["north_america","latin_america","europe","middle_east_africa","asia_pacific"]'::jsonb,
  priority_settings jsonb not null default '{"client_programme_wins":"critical","partnerships_alliances":"high","service_innovation":"critical","geographic_expansion":"high","loyalty_rewards":"high","digital_concierge":"high","leadership_talent":"normal","ma_investment":"high","pricing_offers":"normal","member_sentiment":"normal"}'::jsonb,
  notification_settings jsonb not null default '{"inApp":true,"criticalAlerts":true,"highAlerts":true,"weeklyDigest":true}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workspace_settings enable row level security;
revoke all on table public.workspace_settings from anon, public;
grant select, insert, update on table public.workspace_settings to authenticated;

drop policy if exists "Workspace members can view workspace settings" on public.workspace_settings;
create policy "Workspace members can view workspace settings"
  on public.workspace_settings for select to authenticated
  using (
    exists (
      select 1 from public.organization_members om
      where om.organization_id = workspace_settings.organization_id
        and om.user_id = (select auth.uid())
    )
  );

drop policy if exists "Workspace admins can create workspace settings" on public.workspace_settings;
create policy "Workspace admins can create workspace settings"
  on public.workspace_settings for insert to authenticated
  with check (
    exists (
      select 1 from public.organization_members om
      where om.organization_id = workspace_settings.organization_id
        and om.user_id = (select auth.uid())
        and om.role in ('owner', 'admin')
    )
  );

drop policy if exists "Workspace admins can update workspace settings" on public.workspace_settings;
create policy "Workspace admins can update workspace settings"
  on public.workspace_settings for update to authenticated
  using (
    exists (
      select 1 from public.organization_members om
      where om.organization_id = workspace_settings.organization_id
        and om.user_id = (select auth.uid())
        and om.role in ('owner', 'admin')
    )
  )
  with check (
    exists (
      select 1 from public.organization_members om
      where om.organization_id = workspace_settings.organization_id
        and om.user_id = (select auth.uid())
        and om.role in ('owner', 'admin')
    )
  );

comment on table public.workspace_settings is
  'Shared theme, monitoring scope, signal priorities and notification preferences for each workspace.';
