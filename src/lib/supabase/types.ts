/**
 * Supabase Database type definitions — exact match to production schema.
 *
 * Key schema facts:
 *  - `developments`, `news_articles`, `news_events`, `news_sources` have NO organization_id
 *    They use `company_id` (text) which maps to `competitors.external_id`
 *  - `financial_*` tables have NO organization_id — only competitor_id (uuid)
 *  - `hiring_*`, `technology_*`, `competitors`, `governance_*`, `tasks`, `comments`, `messages`
 *    DO have organization_id
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

// ── Profiles / Auth ────────────────────────────────────────────────────────────
export type ProfileRow = {
  id: string;           // = auth.users.id
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

// ── Organizations ──────────────────────────────────────────────────────────────
export type OrganizationRow = {
  id: string;
  name: string;
  slug: string;
  subdomain: string | null;
  plan: string;
  subscription_status: string;
  max_members: number;
  settings: Json;
  created_at: string;
};

export type OrganizationMemberRow = {
  id: string;
  organization_id: string;
  user_id: string;      // → profiles.id → auth.users.id
  role: "owner" | "admin" | "member" | "viewer";
  joined_at: string;
};

export type WorkspaceSettingsRow = {
  organization_id: string;
  theme: "ocean" | "sage" | "coral" | "violet";
  service_lines: Json;
  geographies: Json;
  priority_settings: Json;
  notification_settings: Json;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

// ── Competitors ────────────────────────────────────────────────────────────────
export type CompetitorRow = {
  logo_storage_path?: string | null;
  logo_updated_at?: string | null;
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  domain: string;
  description: string | null;
  website: string | null;
  is_primary: boolean;
  is_tracked: boolean;
  status: "tracked" | "recently-added" | "paused";
  revenue: string | null;
  revenue_raw: number | null;
  employees: string | null;
  employees_raw: number | null;
  growth: string | null;
  growth_raw: number | null;
  core_services?: string[];
  core_business: string[];
  key_markets: string[];
  scraping_urls: Json;
  added_at: string | null;   // date
  created_at: string;
  updated_at: string;
  external_id: string | null; // links to developments.company_id
};

// ── Governance ─────────────────────────────────────────────────────────────────
export type IntelligenceSourceRow = {
  id: string;
  organization_id: string;
  title: string;
  url: string | null;
  type: "annual_report" | "company_website" | "press_release" | "regulatory" | "news" | "linkedin" | "demo";
  published_at: string | null;
  extracted_evidence: string | null;
  created_at: string;
};

export type GovernanceBoardMemberRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  name: string;
  role: string;
  sub_role: string | null;
  since: string | null;
  nationality: string | null;
  profile_url: string | null;
  highlight_importance: string | null;
  highlight_signal_type: string | null;
  highlight_reason: string | null;
  source_id: string | null;
  created_at: string;
  updated_at: string;
};

export type GovernanceExecutiveRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  name: string;
  role: string;
  sub_role: string | null;
  since: string | null;
  profile_url: string | null;
  source_id: string | null;
  created_at: string;
  updated_at: string;
};

export type GovernanceShareholderRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  name: string;
  percentage: number;
  previous_percentage: number | null;
  as_of_date: string | null;
  source_id: string | null;
  created_at: string;
  updated_at: string;
};

// ── News (org-scoped) ─────────────────────────────────────────────────────────
export type NewsItemRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  title: string;
  summary: string | null;
  url: string | null;
  published_at: string | null;
  category: string | null;
  source_id: string | null;
  created_at: string;
};

// ── Developments (NO organization_id — uses company_id text) ─────────────────
export type DevelopmentRow = {
  id: string;
  company_id: string;         // text — maps to competitors.external_id
  company_name: string;
  category: string;
  event_type: string;
  title: string;
  summary: string;
  published_at: string;
  geography: string | null;
  business_line: string | null;
  source_title: string;
  source_url: string;
  source_type: string;
  source_reliability: number;
  confidence: number;
  importance: number;
  why_it_matters: string | null;
  details: Json;
  created_at: string;
  source_engine: string;
};

// ── News Articles (NO organization_id) ────────────────────────────────────────
export type NewsArticleRow = {
  id: string;
  source_name: string;
  source_url: string;
  article_url: string;
  title: string;
  content: string;
  published_at: string;
  date_source: string | null;
  content_hash: string;
  reliability: number;
  discovered_at: string;
};

// ── News Events (NO organization_id — uses company_id text) ──────────────────
export type NewsEventRow = {
  id: string;
  article_id: string;
  company_id: string;         // text — maps to competitors.external_id
  company_name: string;
  event_type: string;
  category: string;
  title: string;
  summary: string;
  geography: string | null;
  business_line: string | null;
  confidence: number;
  target: string | null;
  created_at: string;
};

// ── News Sources (NO organization_id) ─────────────────────────────────────────
export type NewsSourceRow = {
  id: string;
  name: string;
  source_url: string;
  source_type: string;
  reliability: number;
  active: boolean;
  created_at: string;
  owner_company_id: string | null;
  owner_company_name: string | null;
};

// ── Data Source State ─────────────────────────────────────────────────────────
export type DataSourceStateRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  source_type: string;
  crawl_status: "idle" | "running" | "done" | "failed";
  last_crawled_at: string | null;
  next_crawl_at: string | null;
  error_message: string | null;
  worker_id: string | null;
  claimed_at: string | null;
  created_at: string;
  updated_at: string;
};

// ── Financial (NO organization_id — only competitor_id) ───────────────────────
export type FinancialSourceRow = {
  id: string;
  competitor_id: string;
  source_type: string;
  title: string;
  url: string;
  publisher: string | null;
  document_date: string | null;
  fiscal_year: number | null;
  fiscal_period: string | null;
  published_at: string | null;
  document_hash: string | null;
  reliability_score: number | null;
  extraction_status: string;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type FinancialFactRow = {
  id: string;
  competitor_id: string;
  source_id: string | null;
  metric_code: string;
  metric_name: string;
  value: number;
  unit: string;
  original_currency: string | null;
  original_value: number | null;
  original_value_text: string | null;
  normalized_value: number | null;
  normalized_currency: string | null;
  period_type: "annual" | "quarterly" | "half_year" | "nine_month" | "ttm" | "point_in_time";
  fiscal_year: number | null;
  fiscal_period: string | null;
  period_start: string | null;
  period_end: string | null;
  segment_name: string | null;
  geographic_region: string | null;
  source_page: number | null;
  source_section: string | null;
  extraction_method: string | null;
  validation_status: "pending" | "validated" | "warning" | "rejected";
  validation_score: number | null;
  confidence_score: number | null;
  is_reported: boolean;
  calculation_formula: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type FinancialSegmentRow = {
  id: string;
  competitor_id: string;
  source_id: string | null;
  segment_name: string;
  segment_type: "business" | "geographic" | "product" | "market" | "other";
  comparable_tic_category: string | null;
  revenue: number | null;
  revenue_currency: string | null;
  revenue_growth: number | null;
  organic_growth: number | null;
  operating_profit: number | null;
  operating_margin: number | null;
  fiscal_year: number | null;
  fiscal_period: string | null;
  period_type: string;
  source_page: number | null;
  confidence_score: number | null;
  validation_status: string;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type FinancialGuidanceRow = {
  id: string;
  competitor_id: string;
  source_id: string | null;
  metric_code: string;
  guidance_text: string | null;
  target_value: number | null;
  target_low: number | null;
  target_high: number | null;
  target_currency: string | null;
  target_unit: string | null;
  fiscal_year: number | null;
  guidance_period: string | null;
  announced_at: string | null;
  status: "active" | "achieved" | "missed" | "withdrawn" | "revised" | "expired";
  confidence_score: number | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type FinancialCommentaryRow = {
  id: string;
  competitor_id: string;
  source_id: string | null;
  topic: string;
  subtopic: string | null;
  statement: string;
  sentiment: "positive" | "neutral" | "negative" | "mixed" | null;
  direction: "improving" | "stable" | "deteriorating" | "uncertain" | null;
  business_area: string | null;
  geographic_region: string | null;
  fiscal_year: number | null;
  fiscal_period: string | null;
  source_page: number | null;
  confidence_score: number | null;
  metadata: Json;
  created_at: string;
};

export type FinancialSignalRow = {
  id: string;
  competitor_id: string;
  signal_type: string;
  signal_title: string;
  signal_summary: string;
  signal_strength: number | null;
  direction: "positive" | "negative" | "neutral" | "mixed" | null;
  severity: "low" | "medium" | "high" | "critical" | null;
  metric_code: string | null;
  period_type: string | null;
  fiscal_year: number | null;
  fiscal_period: string | null;
  evidence: Json;
  calculation: Json;
  generated_by: string | null;
  confidence_score: number | null;
  status: "active" | "resolved" | "superseded";
  created_at: string;
  updated_at: string;
};

export type FinancialExtractionJobRow = {
  id: string;
  competitor_id: string;
  source_id: string | null;
  job_type: string;
  status: string;
  attempt_count: number;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  payload: Json;
  created_at: string;
  updated_at: string;
};

// ── Hiring (has organization_id) ──────────────────────────────────────────────
export type HiringTargetRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  source_type: string;
  location: string;
  title_filter: string | null;
  source_url: string | null;
  requested_quantity: number;
  refresh_interval_hours: number;
  last_attempt_at: string | null;
  last_successful_crawl_at: string | null;
  next_refresh_at: string;
  last_status: string;
  last_job_count: number;
  last_error_message: string | null;
  refresh_worker_id: string | null;
  refresh_claimed_at: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type HiringRunRow = {
  run_id: string;
  organization_id: string;
  status: "queued" | "running" | "completed" | "partial" | "failed";
  total_targets: number;
  completed_targets: number;
  successful_targets: number;
  empty_targets: number;
  failed_targets: number;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  error_message: string | null;
  metadata: Json;
};

export type HiringRunTargetRow = {
  id: string;
  run_id: string;
  target_id: string;
  sequence_no: number;
  requested_quantity: number;
  status: string;
  started_at: string | null;
  finished_at: string | null;
  found_count: number;
  new_jobs_count: number;
  updated_jobs_count: number;
  unchanged_jobs_count: number;
  scrape_attempted: boolean;
  error_message: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type HiringJobRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  source_type: string;
  external_job_id: string;
  title: string;
  canonical_url: string | null;
  company_name: string | null;
  company_verified: boolean | null;
  description: string | null;
  location: string | null;
  department: string | null;
  category: string | null;
  posted_text: string | null;
  posted_at: string | null;
  applicant_count: number | null;
  employment_type: string | null;
  work_arrangement: string | null;
  first_seen_at: string;
  last_seen_at: string;
  last_changed_at: string | null;
  is_active: boolean;
  content_hash: string | null;
  raw_data: Json;
  created_at: string;
  updated_at: string;
};

export type HiringJobSnapshotRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  target_id: string;
  run_id: string;
  run_target_id: string;
  job_id: string;
  observed_at: string;
  title: string;
  canonical_url: string | null;
  company_name: string | null;
  company_verified: boolean | null;
  description: string | null;
  location: string | null;
  posted_text: string | null;
  posted_at: string | null;
  applicant_count: number | null;
  employment_type: string | null;
  work_arrangement: string | null;
  content_hash: string | null;
  change_type: "new" | "changed" | "unchanged";
  raw_data: Json;
  created_at: string;
};

// ── Technology (has organization_id) ──────────────────────────────────────────
export type TechnologyAssetRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  hostname: string;
  asset_type: string;
  environment: string | null;
  first_seen_at: string;
  last_seen_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type TechnologyScanRow = {
  id: string;
  organization_id: string;
  competitor_id: string | null;
  status: string;
  started_at: string;
  completed_at: string | null;
  target_count: number;
  active_asset_count: number;
  observed_asset_count: number;
  error_count: number;
  metadata: Json;
  created_at: string;
};

export type TechnologyObservationRow = {
  id: string;
  asset_id: string;
  scan_id: string | null;
  observed_at: string;
  reachable: boolean;
  scheme: string | null;
  requested_url: string | null;
  final_url: string | null;
  status_code: number | null;
  content_type: string | null;
  content_length: number | null;
  server: string | null;
  powered_by: string | null;
  response_time_ms: number | null;
  body_truncated: boolean;
  observation_json: Json;
  fingerprint_hash: string;
  created_at: string;
};

export type TechnologyDetectionRow = {
  id: string;
  observation_id: string;
  technology: string;
  category: string;
  vendor: string | null;
  version: string | null;
  confidence: number;
  detection_json: Json;
  created_at: string;
};

export type TechnologyEvidenceRow = {
  id: string;
  detection_id: string;
  evidence_group: string;
  evidence_type: string;
  evidence_value: string;
  weight: number;
  created_at: string;
};

export type TechnologyChangeEventRow = {
  id: string;
  asset_id: string;
  observation_id: string;
  detected_at: string;
  change_type: "added" | "removed" | "version_changed" | "confidence_changed";
  technology: string;
  previous_value: Json | null;
  current_value: Json | null;
  created_at: string;
};

// ── Real-time intelligence notifications ───────────────────────────────────────
export type IntelligenceNotificationRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  pillar: "digital" | "service" | "operational";
  event_type: string;
  title: string;
  summary: string | null;
  source_url: string | null;
  action_url?: string | null;
  labels?: string[];
  source_table?: "intelligence_notifications" | "notifications";
  entity_type: string;
  entity_id: string | null;
  label: "new" | "updated";
  is_new: boolean;
  read_at: string | null;
  payload: Json;
  created_at: string;
};

export type IntelligenceNotificationUserStateRow = {
  notification_id: string;
  organization_id: string;
  user_id: string;
  dismissed_at: string | null;
  reminder_at: string | null;
  reminder_fired_at: string | null;
  read_at: string | null;
  created_at: string;
  updated_at: string;
};

// ── Cross-pillar intelligence (workspace-scoped) ───────────────────────────────
export type TechnologyIntelligenceFindingRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  pillar: string;
  category: string;
  item_name: string;
  description: string | null;
  manufacturer: string | null;
  model: string | null;
  operational_role: string | null;
  location: string | null;
  source_url: string | null;
  source_domain: string | null;
  source_title: string | null;
  source_published_at: string | null;
  evidence_type: string;
  confidence: number;
  status: string;
  observed_at: string | null;
  extra: Json;
  created_at: string;
  updated_at: string;
};

export type BusinessModelCanvasRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  content: Json;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskRow = {
  id: string;
  organization_id: string;
  competitor_id: string | null;
  competitor_name: string | null;
  section_type: string | null;
  intelligence_id: string | null;
  assigned_to_id: string | null;
  assigned_to_name: string | null;
  title: string;
  description: string | null;
  priority: "low" | "medium" | "high";
  status: "open" | "in_progress" | "done" | "cancelled";
  due_date: string | null;
  created_at: string;
  updated_at: string;
};

export type CommentRow = {
  id: string;
  organization_id: string;
  competitor_id: string | null;
  section_type: string | null;
  item_id: string | null;
  parent_comment_id: string | null;
  author_id: string;
  author_name: string;
  author_initials: string;
  content: string;
  resolved: boolean;
  created_at: string;
};

export type MessageRow = {
  id: string;
  organization_id: string;
  competitor_id: string | null;
  section_type: string | null;
  author_id: string;
  author_name: string;
  author_initials: string;
  content: string;
  created_at: string;
};

// ── API Keys ──────────────────────────────────────────────────────────────────
export type ApiKeyRow = {
  id: string;
  organization_id: string;
  key_name: string;
  key_hash: string;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
};

// ── Data Source State ──────────────────────────────────────────────────────────

// ── Database interface ─────────────────────────────────────────────────────────
type Row<T> = T;
type Insert<T> = Partial<T>;
type Update<T> = Partial<T>;

export type Database = {
  public: {
    Tables: {
      profiles:              { Row: Row<ProfileRow>;              Insert: Insert<ProfileRow>;              Update: Update<ProfileRow>; Relationships: [] };
      organizations:         { Row: Row<OrganizationRow>;         Insert: Insert<OrganizationRow>;         Update: Update<OrganizationRow>; Relationships: [] };
      organization_members:  { Row: Row<OrganizationMemberRow>;   Insert: Insert<OrganizationMemberRow>;   Update: Update<OrganizationMemberRow>; Relationships: [] };
      workspace_settings:    { Row: Row<WorkspaceSettingsRow>;     Insert: Insert<WorkspaceSettingsRow>;     Update: Update<WorkspaceSettingsRow>; Relationships: [] };
      competitors:           { Row: Row<CompetitorRow>;           Insert: Insert<CompetitorRow>;           Update: Update<CompetitorRow>; Relationships: [] };
      intelligence_sources:  { Row: Row<IntelligenceSourceRow>;   Insert: Insert<IntelligenceSourceRow>;   Update: Update<IntelligenceSourceRow>; Relationships: [] };
      intelligence_notifications: { Row: Row<IntelligenceNotificationRow>; Insert: Insert<IntelligenceNotificationRow>; Update: Update<IntelligenceNotificationRow>; Relationships: [] };
      intelligence_notification_user_state: { Row: Row<IntelligenceNotificationUserStateRow>; Insert: Insert<IntelligenceNotificationUserStateRow>; Update: Update<IntelligenceNotificationUserStateRow>; Relationships: [] };
      governance_board_members: { Row: Row<GovernanceBoardMemberRow>; Insert: Insert<GovernanceBoardMemberRow>; Update: Update<GovernanceBoardMemberRow>; Relationships: [] };
      governance_executives: { Row: Row<GovernanceExecutiveRow>;  Insert: Insert<GovernanceExecutiveRow>;  Update: Update<GovernanceExecutiveRow>; Relationships: [] };
      governance_shareholders: { Row: Row<GovernanceShareholderRow>; Insert: Insert<GovernanceShareholderRow>; Update: Update<GovernanceShareholderRow>; Relationships: [] };
      news_items:            { Row: Row<NewsItemRow>;             Insert: Insert<NewsItemRow>;             Update: Update<NewsItemRow>; Relationships: [] };
      developments:          { Row: Row<DevelopmentRow>;          Insert: Insert<DevelopmentRow>;          Update: Update<DevelopmentRow>; Relationships: [] };
      news_articles:         { Row: Row<NewsArticleRow>;          Insert: Insert<NewsArticleRow>;          Update: Update<NewsArticleRow>; Relationships: [] };
      news_events:           { Row: Row<NewsEventRow>;            Insert: Insert<NewsEventRow>;            Update: Update<NewsEventRow>; Relationships: [] };
      news_sources:          { Row: Row<NewsSourceRow>;           Insert: Insert<NewsSourceRow>;           Update: Update<NewsSourceRow>; Relationships: [] };
      data_source_state:     { Row: Row<DataSourceStateRow>;      Insert: Insert<DataSourceStateRow>;      Update: Update<DataSourceStateRow>; Relationships: [] };
      financial_sources:     { Row: Row<FinancialSourceRow>;      Insert: Insert<FinancialSourceRow>;      Update: Update<FinancialSourceRow>; Relationships: [] };
      financial_facts:       { Row: Row<FinancialFactRow>;        Insert: Insert<FinancialFactRow>;        Update: Update<FinancialFactRow>; Relationships: [] };
      financial_segments:    { Row: Row<FinancialSegmentRow>;     Insert: Insert<FinancialSegmentRow>;     Update: Update<FinancialSegmentRow>; Relationships: [] };
      financial_guidance:    { Row: Row<FinancialGuidanceRow>;    Insert: Insert<FinancialGuidanceRow>;    Update: Update<FinancialGuidanceRow>; Relationships: [] };
      financial_commentary:  { Row: Row<FinancialCommentaryRow>;  Insert: Insert<FinancialCommentaryRow>;  Update: Update<FinancialCommentaryRow>; Relationships: [] };
      financial_signals:     { Row: Row<FinancialSignalRow>;      Insert: Insert<FinancialSignalRow>;      Update: Update<FinancialSignalRow>; Relationships: [] };
      financial_extraction_jobs: { Row: Row<FinancialExtractionJobRow>; Insert: Insert<FinancialExtractionJobRow>; Update: Update<FinancialExtractionJobRow>; Relationships: [] };
      hiring_targets:        { Row: Row<HiringTargetRow>;         Insert: Insert<HiringTargetRow>;         Update: Update<HiringTargetRow>; Relationships: [] };
      hiring_runs:           { Row: Row<HiringRunRow>;            Insert: Insert<HiringRunRow>;            Update: Update<HiringRunRow>; Relationships: [] };
      hiring_run_targets:    { Row: Row<HiringRunTargetRow>;      Insert: Insert<HiringRunTargetRow>;      Update: Update<HiringRunTargetRow>; Relationships: [] };
      hiring_jobs:           { Row: Row<HiringJobRow>;            Insert: Insert<HiringJobRow>;            Update: Update<HiringJobRow>; Relationships: [] };
      hiring_job_snapshots:  { Row: Row<HiringJobSnapshotRow>;    Insert: Insert<HiringJobSnapshotRow>;    Update: Update<HiringJobSnapshotRow>; Relationships: [] };
      technology_assets:     { Row: Row<TechnologyAssetRow>;      Insert: Insert<TechnologyAssetRow>;      Update: Update<TechnologyAssetRow>; Relationships: [] };
      technology_scans:      { Row: Row<TechnologyScanRow>;       Insert: Insert<TechnologyScanRow>;       Update: Update<TechnologyScanRow>; Relationships: [] };
      technology_observations: { Row: Row<TechnologyObservationRow>; Insert: Insert<TechnologyObservationRow>; Update: Update<TechnologyObservationRow>; Relationships: [] };
      technology_detections: { Row: Row<TechnologyDetectionRow>;  Insert: Insert<TechnologyDetectionRow>;  Update: Update<TechnologyDetectionRow>; Relationships: [] };
      technology_evidence:   { Row: Row<TechnologyEvidenceRow>;   Insert: Insert<TechnologyEvidenceRow>;   Update: Update<TechnologyEvidenceRow>; Relationships: [] };
      technology_change_events: { Row: Row<TechnologyChangeEventRow>; Insert: Insert<TechnologyChangeEventRow>; Update: Update<TechnologyChangeEventRow>; Relationships: [] };
      technology_intelligence_findings: { Row: Row<TechnologyIntelligenceFindingRow>; Insert: Insert<TechnologyIntelligenceFindingRow>; Update: Update<TechnologyIntelligenceFindingRow>; Relationships: [] };
      business_model_canvases: { Row: Row<BusinessModelCanvasRow>; Insert: Insert<BusinessModelCanvasRow>; Update: Update<BusinessModelCanvasRow>; Relationships: [] };
      tasks:                 { Row: Row<TaskRow>;                 Insert: Insert<TaskRow>;                 Update: Update<TaskRow>; Relationships: [] };
      comments:              { Row: Row<CommentRow>;              Insert: Insert<CommentRow>;              Update: Update<CommentRow>; Relationships: [] };
      messages:              { Row: Row<MessageRow>;              Insert: Insert<MessageRow>;              Update: Update<MessageRow>; Relationships: [] };
      api_keys:              { Row: Row<ApiKeyRow>;               Insert: Insert<ApiKeyRow>;               Update: Update<ApiKeyRow>; Relationships: [] };
    };
    Views: Record<string, never> & { rm_opportunity_signals: { Row: { organization_id: string; signal_id: string; kind: string; title: string; excerpt: string | null; url: string; observed_at: string; date_label: string; priority: string }; Relationships: [] } };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
};


/** Sourced industrial facility record used by the Technology intelligence workspace. */
export type IndustrialFacilityRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  canonical_name: string;
  normalized_name: string;
  facility_key: string;
  facility_type: string;
  address: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  source_url: string | null;
  source_title: string | null;
  source_domain: string | null;
  confidence: number;
  discovery_status: string;
  last_verified_at: string | null;
  first_seen_at: string;
  last_seen_at: string;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

/** Sourced industrial equipment record used by the Technology intelligence workspace. */
export type IndustrialEquipmentInventoryRow = {
  id: string;
  organization_id: string;
  competitor_id: string;
  facility_id: string | null;
  facility_key: string;
  inventory_key: string;
  equipment_name: string;
  normalized_name: string;
  category: string;
  manufacturer: string | null;
  model: string | null;
  quantity: number | null;
  relationship: string;
  inventory_status: string;
  confidence: number;
  first_seen_at: string;
  last_seen_at: string;
  last_verified_at: string | null;
  reviewer_notes: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};
