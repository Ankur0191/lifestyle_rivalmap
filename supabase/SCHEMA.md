# Rivalmap database foundation

Project: `lifestyle_rivalmap` (`sfdggtcyzqmksgilzyea`)
Database: PostgreSQL 17, Supabase
Architecture: shared SaaS core with an isolated-dedicated deployment mode.

## Migration history

The following migrations were applied to the connected Supabase project:

| Version | Name |
|---|---|
| 20261102091212 | rivalmap_core_multitenant_foundation |
| 20261102091541 | rivalmap_security_hardening_and_tenant_integrity |
| 20261102091732 | rivalmap_explicit_permission_policies |
| 20261102091813 | rivalmap_foreign_key_indexes |
| 20261102091930 | rivalmap_final_policy_and_index_cleanup |\n| 20261110182000 | phase2_platform_workspace_provisioning_and_email_bound_claims |

The five migrations above were applied directly to the connected Supabase project and verified in its migration history. Their SQL bodies have not yet been mirrored into this repository's `supabase/migrations` directory; before provisioning a second project or dedicated deployment, export/sync the exact migration SQL into version control and use the repository-managed migration workflow. Do not replay these DDL statements against this already-provisioned project.

## Tenant and deployment model

- `app_private.deployment_instances`: deployment registry; the current project is a shared SaaS deployment.
- `organizations`: workspace tenant, linked to one deployment instance, with `hosting_mode = shared | dedicated`.
- Dedicated enterprise mode means a separate Supabase project/database per enterprise tenant, using the same schema and application code. It is not a row-level flag that permits multiple dedicated customers to share database rows.
- `profiles`: profile for each Supabase Auth user.
- `organization_members`: workspace membership, member status, reporting line and invitation provenance.

## Roles and permissions

- Global templates: CEO, CFO, CSO, CIO, CTO, Project Manager, Finance Analyst, Strategy Analyst, Research Analyst, Analyst and Viewer.
- Workspace copies: `workspace_roles`.
- Assignments: `member_role_assignments`.
- Permission catalog and grants: `permission_catalog`, `workspace_role_permissions`, `member_permission_overrides`.
- Delegation boundaries: `role_delegation_templates`, `role_delegation_rules`.
- Pillar permissions: `member_pillar_access` with `none | read | contribute | admin`.
- The creator of a workspace is always assigned CEO by `create_workspace_for_current_user`.
- CEO may assign the C-suite. CTO can delegate to Project Managers, Analysts, Research Analysts and Viewers. CFO, CSO and CIO have scoped delegation to their respective analyst roles. No delegated template can grant CEO.

## Eleven pillar APIs

Each pillar has a domain table; records link to normalized `intelligence_items` and source/evidence rows.

| Pillar code | Domain table |
|---|---|
| business-intelligence | pillar_business_intelligence |
| financial-intelligence | pillar_financial_intelligence |
| ma-intelligence | pillar_ma_intelligence |
| strategic-movement | pillar_strategic_movement |
| governance-intelligence | pillar_governance_intelligence |
| commercial-feedback | pillar_commercial_feedback |
| digital-social-intelligence | pillar_digital_social_intelligence |
| business-client-intelligence | pillar_business_client_intelligence |
| threat-intelligence | pillar_threat_intelligence |
| corporate-intelligence | pillar_corporate_intelligence |
| consumer-sentiment | pillar_consumer_sentiment |

Executive Reports are cross-pillar synthesis, not a twelfth intelligence pillar.

## Research and operational data

- Persistent competitor registry: `competitors`, `competitor_aliases`, `competitor_relationships`, `competitor_pillars`.
- Source and ingestion pipeline: `intelligence_sources`, `ingestion_runs`.
- Evidence-backed normalized feed: `intelligence_items`, `intelligence_evidence`.
- Analysis and output: `executive_reports`, `executive_report_items`.
- Team execution: `projects`, `project_members`, `tasks`, `task_comments`.
- Workspace operations: `workspace_settings`, `workspace_invitations`, `organization_domains`, `workspace_integrations`, `notifications`, `saved_views`, `audit_events`.

## Security model

- RLS is enabled on all 49 public tables.
- Every tenant-owned row carries an `organization_id`, with composite foreign keys on related records to prevent cross-tenant references.
- Membership, permission, pillar-access and delegation checks live in non-exposed `app_private` helper functions.
- Public workspace bootstrap is an invoker RPC which delegates to a private, checked function. It uses `auth.uid()`; unauthenticated workspace creation is rejected.
- CEO identity and deployment placement are immutable through ordinary workspace updates.
- Authenticated Data API grants are explicit; anonymous Data API table privileges are revoked.
- The Supabase Security Advisor returned no findings after the hardening migrations.
- An unauthenticated SQL/RPC attempt to create a workspace was rejected with SQLSTATE `28000`; the organization count remained zero.

## Authentication note

This step created the database-side profile bootstrap trigger and workspace bootstrap RPC. It did not change the Supabase Auth dashboard's email-confirmation setting, nor implement the login/signup frontend. The requested temporary no-email/OTP-verification flow belongs to Step 2 (Auth UI + Auth provider settings).

## Aspire workspace active

- Workspace: `Aspire`
- Workspace UUID: `a16128cf-ec00-41b6-a3cb-d6c1600ea356`
- Slug: `aspire`
- Industry vertical: `lifestyle_concierge`
- Status: `active`
- Onboarding: `active`
- Hosting: `shared`
- Timezone: `Asia/Kolkata`
- CEO: claimed and assigned. The CEO identity is stored in the customer project and is not a platform administrator by default.

## Quintessentially workspace pre-provisioned

- Workspace: `Quintessentially`
- Workspace UUID: `2daff446-e689-42c0-8450-0fbc18dff271`
- Slug: `quintessentially`
- Industry vertical: `lifestyle_concierge`
- Status: `active` (workspace record provisioned)
- Onboarding: `pending_ceo_claim`
- Hosting: `shared` (dedicated database provisioning is a separately authorized platform action)
- Timezone: `Asia/Kolkata`
- Region: `Global`
- CEO: not assigned. `created_by` and `ceo_user_id` remain null, and the workspace has no members until its authorized CEO claims it.
- Claim: a one-time 256-bit token is represented only by its SHA-256 digest in `app_private.workspace_provisioning_claims`. The current claim expires on 10 December 2026. Do not put the raw token in Git, query logs, URL parameters or source control.
- Claim operation: the authenticated, email-verified CEO opens the organization-specific `/onboarding/claim?organizationId=<workspace UUID>` link and enters the one-time code. The database RPC checks the token, expiry and unclaimed state, then assigns that authenticated user as CEO exactly once.

## Platform-managed workspace provisioning and CEO claims

- `app_private.platform_provision_lifestyle_workspace` creates a pre-provisioned tenant, copies the 11 role templates, role permissions, delegation rules, active pillars, workspace settings and per-role preferences, and leaves `created_by` and `ceo_user_id` null. The CEO email and token may both be omitted so a company can be created before the CEO is selected; the claim is issued later with `platform_issue_workspace_claim`.
- When a CEO email and token are supplied at provisioning, the function creates a single-use claim record with a SHA-256 token digest, authorized CEO email and expiry. When omitted together, it creates no claim row. No Auth user or organization member is created during provisioning.
- `public.platform_provision_lifestyle_workspace`, `public.platform_issue_workspace_claim` and `public.platform_revoke_workspace_claim` are service-role-only RPCs. They are intended exclusively for the isolated server-side adapter in the Rivalmap Super Admin application.
- Claim issuance and rotation invalidate the previous code. Revocation invalidates the outstanding code. Audit events store the platform actor email, authorized CEO email and event; they never store the raw code.
- `app_private.claim_provisioned_workspace` requires an authenticated user with a verified email. When `claim_email` is set, it must match the verified Auth email before CEO membership is created.
- Raw claim codes must not be placed in URLs, source control, database rows, audit logs or browser analytics. Send the organization-specific onboarding URL and the one-time code separately.
- The customer-facing Lifestyle app is available at `https://lifestylerivalmap.vercel.app`. Vercel Authentication is scoped to Preview deployments; Supabase Auth, tenant RLS and membership checks protect production customer data.

## Workspace and role-specific preferences

- `workspace_settings`: each workspace's own baseline theme, service lines, geographies, priorities, alerts and defaults.
- `role_preference_templates`: global starter presets copied into every workspace.
- `workspace_role_preferences`: independent per-workspace defaults for every role, with theme, priority weights/focus, dashboard widgets/layout, notifications, filters, date window and locale.
- `member_workspace_preferences`: individual member overrides layered over their role settings.
- `get_my_workspace_preferences(organization_id)`: authenticated, RLS-respecting function that resolves settings in this order: workspace baseline → primary role defaults → personal overrides.

Aspire currently has 11 role-specific settings rows. Its default themes and priorities are deliberately differentiated: CEO violet/executive materiality; CFO ocean/financial materiality; CSO coral/strategic impact; CIO sage/intelligence quality; CTO violet/technical impact; with separate presets for project managers, finance analysts, strategy analysts, research analysts, analysts and viewers.

For other companies in the same vertical, provision a new organization row with a different UUID and the same `industry = 'lifestyle_concierge'`. Competitors, workspace settings, role preferences, memberships, intelligence and reports all remain scoped by that organization's ID.

## Business & service mix evidence model

- `public.competitor_service_mix` stores one tenant-scoped row per competitor and service line.
- The row references `competitors` through the composite `(organization_id, competitor_id)` foreign key, preventing cross-workspace company links.
- Each row stores `presence_level`, capability notes, an evidence summary, JSONB source references, confidence, checked timestamp, active flag and display order.
- Allowed presence values are `strong`, `established`, `limited` and `not_evidenced`. `not_evidenced` means no direct first-party evidence was located during the review; it is not an assertion that the provider does not offer the service.
- The table has RLS enabled. Reads require `business-client-intelligence:read`; create, update and delete require `business-client-intelligence:contribute`.
- The Aspire workspace baseline is populated for 10 companies across 7 service lines (70 cells). Each positive cell stores at least one first-party source URL and evidence note; negative-evidence cells store an explicit review note.
- The dashboard reads this table through a server-only service-role query after resolving the authenticated active tenant. The tenant ID is included in every database predicate and the Next.js Data Cache key. Cached reads revalidate after 15 minutes.
- The schema and sort-order changes are recorded as `20261112142404_competitor_service_mix` and `20261112142420_competitor_service_mix_display_order`. The current connected Supabase project has the schema applied and Aspire baseline data seeded.
