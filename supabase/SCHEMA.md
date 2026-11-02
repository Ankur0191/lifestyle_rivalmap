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
| 20261102091930 | rivalmap_final_policy_and_index_cleanup |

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

## Aspire workspace provisioned

- Workspace: `Aspire`
- Workspace UUID: `a16128cf-ec00-41b6-a3cb-d6c1600ea356`
- Slug: `aspire`
- Industry vertical: `lifestyle_concierge`
- Status: `trial`
- Onboarding: `pending_ceo_claim`
- Hosting: `shared` (dedicated database provisioning is a separately authorized platform action)
- Timezone: `Asia/Kolkata`
- Enabled pillars: all 11
- Competitors: none seeded; Aspire's competitor registry is independent and starts empty.
- CEO: not assigned yet. The current Supabase Auth project contains no users, so the workspace is intentionally unclaimed. A one-time 256-bit claim token is held by the workspace operator; only its SHA-256 digest is stored in the private provisioning schema. The public claim RPC requires an authenticated user and a valid, unexpired token, then assigns that user as CEO exactly once.

## Workspace and role-specific preferences

- `workspace_settings`: each workspace's own baseline theme, service lines, geographies, priorities, alerts and defaults.
- `role_preference_templates`: global starter presets copied into every workspace.
- `workspace_role_preferences`: independent per-workspace defaults for every role, with theme, priority weights/focus, dashboard widgets/layout, notifications, filters, date window and locale.
- `member_workspace_preferences`: individual member overrides layered over their role settings.
- `get_my_workspace_preferences(organization_id)`: authenticated, RLS-respecting function that resolves settings in this order: workspace baseline → primary role defaults → personal overrides.

Aspire currently has 11 role-specific settings rows. Its default themes and priorities are deliberately differentiated: CEO violet/executive materiality; CFO ocean/financial materiality; CSO coral/strategic impact; CIO sage/intelligence quality; CTO violet/technical impact; with separate presets for project managers, finance analysts, strategy analysts, research analysts, analysts and viewers.

For other companies in the same vertical, provision a new organization row with a different UUID and the same `industry = 'lifestyle_concierge'`. Competitors, workspace settings, role preferences, memberships, intelligence and reports all remain scoped by that organization's ID.


## Financial-intelligence data foundation

Provisioned on `lifestyle_rivalmap` on 2026-11-02. The schema is designed to extend the existing shared workspace model rather than duplicate the separate TICRivalmap implementation.

### Data model

- `financial_entity_profiles`: per-workspace company/entity configuration: industry taxonomy and code, listing status, country, reporting currency, accounting standard, fiscal year-end, identifiers, ticker/exchange and consolidation scope.
- `financial_documents`: discovered and downloaded annual/quarterly reports, regulatory filings, earnings releases, presentations, transcripts and financial pages. Each document references the canonical workspace source record.
- `financial_facts`: source-backed normalized company facts, with reported/original/normalized values, currency and scale, period, segment/geography, XBRL tag, extraction method, page/section, validation and confidence.
- `financial_market_observations`: timestamped market price, market capitalization, shares outstanding and annual dividend observations for listed entities.
- `financial_ratios`: calculated ratios with formula/version, periods, status, confidence and completeness.
- `financial_ratio_components`: auditable lineage from each ratio back to source facts or market observations.
- `financial_segments`, `financial_guidance`, `financial_commentary`: operating and geographic segment results, management guidance, and earnings/management commentary.
- `financial_signals`: derived signals that can link back into canonical `intelligence_items`.
- `financial_extraction_jobs`: idempotent discovery, retrieval, extraction, validation, ratio-calculation and signal-generation work queue.
- `financial_metric_catalog` and `financial_industry_metric_profiles`: shared metric definitions, formula specifications, required inputs, units, public-listing requirements, industry applicability and comparison direction.

### Multi-tenant and industry model

All 11 tenant-owned financial tables carry both `organization_id` and `competitor_id`. Composite foreign keys prevent a financial record from linking to a company, source, document or intelligence item belonging to another workspace. All 13 financial tables have RLS enabled and 22 policies are present: tenant data access uses the `financial-intelligence` pillar permissions; global metric definitions are read-only to authenticated users and managed by server-side code.

The existing `intelligence_sources` table remains the single source registry. Financial source URLs should be registered there with the financial pillar and source configuration; `financial_documents` stores discovered document instances, hashes, extraction state and storage locations. This avoids two competing source catalogues.

Industry is stored as `industry_scheme + industry_code` rather than a hard-coded industry enum, so company profiles can use GICS, NAICS, SIC, NACE, ICB or a workspace-specific taxonomy. The `internal/all` metric profile is a cross-industry default; sector-specific applicability and benchmark rules can override it without changing the metric catalogue.

### Initial metric coverage

The shared catalogue contains 65 active metric definitions at initial seed time (reported inputs, market observations, derived inputs and ratio formulas). The CEO output set covers all requested measures: EPS; P/E, P/B, P/S, dividend yield/payout; gross/operating/net margins, ROE, ROA, ROIC; current/quick ratios; debt/equity, interest coverage, DSCR; and inventory/asset/receivables turnover. Five additional ratios are included: liabilities/equity, EBITDA margin, free-cash-flow margin, net-debt/EBITDA and revenue growth.

Formula safeguards:
- Market valuation ratios are conditional on public listing and usable market observations.
- P/E and other division-based ratios require valid denominators; unavailable/negative-denominator cases should not be presented as meaningful multiples.
- ROE and ROA use average equity/assets; ROIC uses NOPAT and average invested capital.
- Quick ratio uses cash, short-term investments and receivables; inventory and prepaid expenses are excluded.
- Debt/equity uses interest-bearing debt; total liabilities/equity is separately defined.
- DSCR defaults to cash flow available for debt service / principal plus interest, with sector-specific variants such as NOI for real estate kept explicit.
- Book value per share uses period-end shares, while basic EPS uses weighted-average common shares.

### Operational status and migration note

The live target currently has 13 financial tables, 13 with RLS enabled, 22 finance policies, 24 baseline industry-profile rows, and no company financial profiles/documents/facts/ratios seeded yet. Aspire's financial-intelligence pillar is enabled and the CEO currently has admin access. No financial scrape or extraction job has been run.

The follow-on index/formula refinement migration is recorded as `20261102153530_financial_intelligence_indexes_and_formula_refinements`. The original foundation DDL was provisioned directly to the live database before being mirrored into this repository; **export and commit that complete foundation SQL before provisioning a second Supabase project or dedicated tenant database**. Do not replay the base DDL on the already-provisioned target.
