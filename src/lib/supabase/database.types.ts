export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          details: Json
          entity_id: string | null
          entity_table: string | null
          event_type: string
          id: string
          ip_address: unknown
          organization_id: string
          summary: string | null
          user_agent: string | null
        }
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_table?: string | null
          event_type: string
          id?: string
          ip_address?: unknown
          organization_id: string
          summary?: string | null
          user_agent?: string | null
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          details?: Json
          entity_id?: string | null
          entity_table?: string | null
          event_type?: string
          id?: string
          ip_address?: unknown
          organization_id?: string
          summary?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      competitor_aliases: {
        Row: {
          alias: string
          competitor_id: string
          created_at: string
          id: string
          normalized_alias: string
          organization_id: string
        }
        Insert: {
          alias: string
          competitor_id: string
          created_at?: string
          id?: string
          normalized_alias: string
          organization_id: string
        }
        Update: {
          alias?: string
          competitor_id?: string
          created_at?: string
          id?: string
          normalized_alias?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competitor_aliases_organization_id_competitor_id_fkey"
            columns: ["organization_id", "competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      competitor_pillars: {
        Row: {
          competitor_id: string
          created_at: string
          enabled: boolean
          id: string
          monitoring_configuration: Json
          organization_id: string
          pillar_id: string
          updated_at: string
        }
        Insert: {
          competitor_id: string
          created_at?: string
          enabled?: boolean
          id?: string
          monitoring_configuration?: Json
          organization_id: string
          pillar_id: string
          updated_at?: string
        }
        Update: {
          competitor_id?: string
          created_at?: string
          enabled?: boolean
          id?: string
          monitoring_configuration?: Json
          organization_id?: string
          pillar_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "competitor_pillars_organization_id_competitor_id_fkey"
            columns: ["organization_id", "competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "competitor_pillars_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      competitor_relationships: {
        Row: {
          created_at: string
          from_competitor_id: string
          id: string
          notes: string | null
          organization_id: string
          relationship_type: string
          source_url: string | null
          to_competitor_id: string
          valid_from: string | null
          valid_to: string | null
        }
        Insert: {
          created_at?: string
          from_competitor_id: string
          id?: string
          notes?: string | null
          organization_id: string
          relationship_type: string
          source_url?: string | null
          to_competitor_id: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          created_at?: string
          from_competitor_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          relationship_type?: string
          source_url?: string | null
          to_competitor_id?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competitor_relationships_organization_id_from_competitor_i_fkey"
            columns: ["organization_id", "from_competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "competitor_relationships_organization_id_to_competitor_id_fkey"
            columns: ["organization_id", "to_competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      competitors: {
        Row: {
          added_by: string | null
          core_services: string[]
          created_at: string
          description: string | null
          domain: string | null
          external_reference: string | null
          id: string
          is_primary: boolean
          is_tracked: boolean
          key_markets: string[]
          logo_url: string | null
          metadata: Json
          name: string
          organization_id: string
          provider_type: string
          scraping_urls: Json
          slug: string
          status: string
          updated_at: string
          website: string | null
        }
        Insert: {
          added_by?: string | null
          core_services?: string[]
          created_at?: string
          description?: string | null
          domain?: string | null
          external_reference?: string | null
          id?: string
          is_primary?: boolean
          is_tracked?: boolean
          key_markets?: string[]
          logo_url?: string | null
          metadata?: Json
          name: string
          organization_id: string
          provider_type?: string
          scraping_urls?: Json
          slug: string
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          added_by?: string | null
          core_services?: string[]
          created_at?: string
          description?: string | null
          domain?: string | null
          external_reference?: string | null
          id?: string
          is_primary?: boolean
          is_tracked?: boolean
          key_markets?: string[]
          logo_url?: string | null
          metadata?: Json
          name?: string
          organization_id?: string
          provider_type?: string
          scraping_urls?: Json
          slug?: string
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competitors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      executive_report_items: {
        Row: {
          analyst_note: string | null
          created_at: string
          id: string
          intelligence_item_id: string
          organization_id: string
          position: number
          report_id: string
        }
        Insert: {
          analyst_note?: string | null
          created_at?: string
          id?: string
          intelligence_item_id: string
          organization_id: string
          position?: number
          report_id: string
        }
        Update: {
          analyst_note?: string | null
          created_at?: string
          id?: string
          intelligence_item_id?: string
          organization_id?: string
          position?: number
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "executive_report_items_organization_id_intelligence_item_i_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: false
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "executive_report_items_organization_id_report_id_fkey"
            columns: ["organization_id", "report_id"]
            isOneToOne: false
            referencedRelation: "executive_reports"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      executive_reports: {
        Row: {
          created_at: string
          created_by: string | null
          executive_summary: string | null
          id: string
          key_findings: Json
          methodology: string | null
          organization_id: string
          period_end: string | null
          period_start: string | null
          published_at: string | null
          published_by: string | null
          recommendations: Json
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          executive_summary?: string | null
          id?: string
          key_findings?: Json
          methodology?: string | null
          organization_id: string
          period_end?: string | null
          period_start?: string | null
          published_at?: string | null
          published_by?: string | null
          recommendations?: Json
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          executive_summary?: string | null
          id?: string
          key_findings?: Json
          methodology?: string | null
          organization_id?: string
          period_end?: string | null
          period_start?: string | null
          published_at?: string | null
          published_by?: string | null
          recommendations?: Json
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "executive_reports_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      ingestion_runs: {
        Row: {
          created_at: string
          created_count: number
          discovered_count: number
          duplicate_count: number
          error_count: number
          error_message: string | null
          finished_at: string | null
          id: string
          organization_id: string
          pillar_id: string | null
          run_type: string
          source_id: string | null
          started_at: string | null
          status: string
          summary: Json
          triggered_by: string | null
          updated_count: number
        }
        Insert: {
          created_at?: string
          created_count?: number
          discovered_count?: number
          duplicate_count?: number
          error_count?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          organization_id: string
          pillar_id?: string | null
          run_type?: string
          source_id?: string | null
          started_at?: string | null
          status?: string
          summary?: Json
          triggered_by?: string | null
          updated_count?: number
        }
        Update: {
          created_at?: string
          created_count?: number
          discovered_count?: number
          duplicate_count?: number
          error_count?: number
          error_message?: string | null
          finished_at?: string | null
          id?: string
          organization_id?: string
          pillar_id?: string | null
          run_type?: string
          source_id?: string | null
          started_at?: string | null
          status?: string
          summary?: Json
          triggered_by?: string | null
          updated_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "ingestion_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ingestion_runs_organization_id_source_id_fkey"
            columns: ["organization_id", "source_id"]
            isOneToOne: false
            referencedRelation: "intelligence_sources"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "ingestion_runs_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_evidence: {
        Row: {
          confidence: number | null
          content_hash: string | null
          created_at: string
          created_by: string | null
          evidence_type: string
          excerpt: string | null
          extracted_at: string | null
          id: string
          intelligence_item_id: string
          organization_id: string
          page_number: number | null
          source_id: string | null
          source_locator: string | null
          source_url: string | null
        }
        Insert: {
          confidence?: number | null
          content_hash?: string | null
          created_at?: string
          created_by?: string | null
          evidence_type?: string
          excerpt?: string | null
          extracted_at?: string | null
          id?: string
          intelligence_item_id: string
          organization_id: string
          page_number?: number | null
          source_id?: string | null
          source_locator?: string | null
          source_url?: string | null
        }
        Update: {
          confidence?: number | null
          content_hash?: string | null
          created_at?: string
          created_by?: string | null
          evidence_type?: string
          excerpt?: string | null
          extracted_at?: string | null
          id?: string
          intelligence_item_id?: string
          organization_id?: string
          page_number?: number | null
          source_id?: string | null
          source_locator?: string | null
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "intelligence_evidence_organization_id_intelligence_item_id_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: false
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "intelligence_evidence_organization_id_source_id_fkey"
            columns: ["organization_id", "source_id"]
            isOneToOne: false
            referencedRelation: "intelligence_sources"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      intelligence_items: {
        Row: {
          business_line: string | null
          category: string | null
          competitor_id: string | null
          confidence: number | null
          created_at: string
          created_by: string | null
          detected_at: string
          event_date: string | null
          function_area: string | null
          geography: string | null
          id: string
          implication: string | null
          ingestion_run_id: string | null
          item_type: string
          metadata: Json
          organization_id: string
          pillar_id: string
          recommended_action: string | null
          record_key: string | null
          severity: string
          source_id: string | null
          source_published_at: string | null
          source_title: string | null
          source_url: string | null
          summary: string | null
          title: string
          updated_at: string
          verification_status: string
          verified_at: string | null
          verified_by: string | null
          why_it_matters: string | null
        }
        Insert: {
          business_line?: string | null
          category?: string | null
          competitor_id?: string | null
          confidence?: number | null
          created_at?: string
          created_by?: string | null
          detected_at?: string
          event_date?: string | null
          function_area?: string | null
          geography?: string | null
          id?: string
          implication?: string | null
          ingestion_run_id?: string | null
          item_type?: string
          metadata?: Json
          organization_id: string
          pillar_id: string
          recommended_action?: string | null
          record_key?: string | null
          severity?: string
          source_id?: string | null
          source_published_at?: string | null
          source_title?: string | null
          source_url?: string | null
          summary?: string | null
          title: string
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
          why_it_matters?: string | null
        }
        Update: {
          business_line?: string | null
          category?: string | null
          competitor_id?: string | null
          confidence?: number | null
          created_at?: string
          created_by?: string | null
          detected_at?: string
          event_date?: string | null
          function_area?: string | null
          geography?: string | null
          id?: string
          implication?: string | null
          ingestion_run_id?: string | null
          item_type?: string
          metadata?: Json
          organization_id?: string
          pillar_id?: string
          recommended_action?: string | null
          record_key?: string | null
          severity?: string
          source_id?: string | null
          source_published_at?: string | null
          source_title?: string | null
          source_url?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
          verification_status?: string
          verified_at?: string | null
          verified_by?: string | null
          why_it_matters?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "intelligence_items_organization_id_competitor_id_fkey"
            columns: ["organization_id", "competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "intelligence_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intelligence_items_organization_id_ingestion_run_id_fkey"
            columns: ["organization_id", "ingestion_run_id"]
            isOneToOne: false
            referencedRelation: "ingestion_runs"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "intelligence_items_organization_id_source_id_fkey"
            columns: ["organization_id", "source_id"]
            isOneToOne: false
            referencedRelation: "intelligence_sources"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "intelligence_items_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_sources: {
        Row: {
          competitor_id: string | null
          configuration: Json
          created_at: string
          created_by: string | null
          id: string
          last_checked_at: string | null
          last_error: string | null
          last_success_at: string | null
          monitoring_enabled: boolean
          normalized_url: string | null
          organization_id: string
          pillar_id: string | null
          refresh_interval_minutes: number
          source_name: string
          source_type: string
          source_url: string | null
          trust_level: string
          updated_at: string
        }
        Insert: {
          competitor_id?: string | null
          configuration?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          last_checked_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          monitoring_enabled?: boolean
          normalized_url?: string | null
          organization_id: string
          pillar_id?: string | null
          refresh_interval_minutes?: number
          source_name: string
          source_type?: string
          source_url?: string | null
          trust_level?: string
          updated_at?: string
        }
        Update: {
          competitor_id?: string | null
          configuration?: Json
          created_at?: string
          created_by?: string | null
          id?: string
          last_checked_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          monitoring_enabled?: boolean
          normalized_url?: string | null
          organization_id?: string
          pillar_id?: string | null
          refresh_interval_minutes?: number
          source_name?: string
          source_type?: string
          source_url?: string | null
          trust_level?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "intelligence_sources_organization_id_competitor_id_fkey"
            columns: ["organization_id", "competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "intelligence_sources_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intelligence_sources_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      member_permission_overrides: {
        Row: {
          created_at: string
          created_by: string | null
          effect: string
          expires_at: string | null
          id: string
          member_id: string
          organization_id: string
          permission_code: string
          reason: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          effect: string
          expires_at?: string | null
          id?: string
          member_id: string
          organization_id: string
          permission_code: string
          reason?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          effect?: string
          expires_at?: string | null
          id?: string
          member_id?: string
          organization_id?: string
          permission_code?: string
          reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_permission_overrides_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "member_permission_overrides_permission_code_fkey"
            columns: ["permission_code"]
            isOneToOne: false
            referencedRelation: "permission_catalog"
            referencedColumns: ["code"]
          },
        ]
      }
      member_pillar_access: {
        Row: {
          access_level: string
          created_at: string
          granted_by: string | null
          id: string
          member_id: string
          organization_id: string
          pillar_id: string
          updated_at: string
        }
        Insert: {
          access_level?: string
          created_at?: string
          granted_by?: string | null
          id?: string
          member_id: string
          organization_id: string
          pillar_id: string
          updated_at?: string
        }
        Update: {
          access_level?: string
          created_at?: string
          granted_by?: string | null
          id?: string
          member_id?: string
          organization_id?: string
          pillar_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_pillar_access_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "member_pillar_access_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      member_role_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          is_primary: boolean
          member_id: string
          organization_id: string
          role_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          is_primary?: boolean
          member_id: string
          organization_id: string
          role_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          is_primary?: boolean
          member_id?: string
          organization_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_role_assignments_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "member_role_assignments_organization_id_role_id_fkey"
            columns: ["organization_id", "role_id"]
            isOneToOne: false
            referencedRelation: "workspace_roles"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      member_workspace_preferences: {
        Row: {
          additional_settings: Json
          created_at: string
          dashboard_overrides: Json
          filter_overrides: Json
          id: string
          member_id: string
          notification_overrides: Json
          organization_id: string
          priority_overrides: Json
          theme_override: string | null
          updated_at: string
        }
        Insert: {
          additional_settings?: Json
          created_at?: string
          dashboard_overrides?: Json
          filter_overrides?: Json
          id?: string
          member_id: string
          notification_overrides?: Json
          organization_id: string
          priority_overrides?: Json
          theme_override?: string | null
          updated_at?: string
        }
        Update: {
          additional_settings?: Json
          created_at?: string
          dashboard_overrides?: Json
          filter_overrides?: Json
          id?: string
          member_id?: string
          notification_overrides?: Json
          organization_id?: string
          priority_overrides?: Json
          theme_override?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_workspace_preferences_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: true
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_url: string | null
          body: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          notification_type: string
          organization_id: string
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          action_url?: string | null
          body?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          notification_type: string
          organization_id: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          action_url?: string | null
          body?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          notification_type?: string
          organization_id?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_domains: {
        Row: {
          created_at: string
          hostname: string
          id: string
          is_primary: boolean
          organization_id: string
          verification_status: string
          verification_token: string | null
          verified_at: string | null
        }
        Insert: {
          created_at?: string
          hostname: string
          id?: string
          is_primary?: boolean
          organization_id: string
          verification_status?: string
          verification_token?: string | null
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          hostname?: string
          id?: string
          is_primary?: boolean
          organization_id?: string
          verification_status?: string
          verification_token?: string | null
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_domains_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          invited_by: string | null
          joined_at: string | null
          organization_id: string
          reports_to_member_id: string | null
          status: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invited_by?: string | null
          joined_at?: string | null
          organization_id: string
          reports_to_member_id?: string | null
          status?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_by?: string | null
          joined_at?: string | null
          organization_id?: string
          reports_to_member_id?: string | null
          status?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_reports_to_member_id_fkey"
            columns: ["organization_id", "reports_to_member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      organizations: {
        Row: {
          ceo_user_id: string | null
          created_at: string
          created_by: string | null
          deployment_instance_id: string
          hosting_mode: string
          id: string
          industry: string
          name: string
          onboarding_status: string
          plan: string
          region: string | null
          settings: Json
          slug: string
          status: string
          timezone: string
          updated_at: string
        }
        Insert: {
          ceo_user_id?: string | null
          created_at?: string
          created_by?: string | null
          deployment_instance_id: string
          hosting_mode?: string
          id?: string
          industry?: string
          name: string
          onboarding_status?: string
          plan?: string
          region?: string | null
          settings?: Json
          slug: string
          status?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          ceo_user_id?: string | null
          created_at?: string
          created_by?: string | null
          deployment_instance_id?: string
          hosting_mode?: string
          id?: string
          industry?: string
          name?: string
          onboarding_status?: string
          plan?: string
          region?: string | null
          settings?: Json
          slug?: string
          status?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      permission_catalog: {
        Row: {
          category: string
          code: string
          description: string
        }
        Insert: {
          category: string
          code: string
          description?: string
        }
        Update: {
          category?: string
          code?: string
          description?: string
        }
        Relationships: []
      }
      pillar_business_client_intelligence: {
        Row: {
          client_name: string | null
          created_at: string
          end_date: string | null
          id: string
          intelligence_item_id: string
          organization_id: string
          partner_name: string | null
          programme_name: string | null
          relationship_status: string
          relationship_type: string
          service_lines: string[]
          start_date: string | null
        }
        Insert: {
          client_name?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          intelligence_item_id: string
          organization_id: string
          partner_name?: string | null
          programme_name?: string | null
          relationship_status?: string
          relationship_type: string
          service_lines?: string[]
          start_date?: string | null
        }
        Update: {
          client_name?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          intelligence_item_id?: string
          organization_id?: string
          partner_name?: string | null
          programme_name?: string | null
          relationship_status?: string
          relationship_type?: string
          service_lines?: string[]
          start_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_business_client_intell_organization_id_intelligence_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_business_intelligence: {
        Row: {
          business_model: string | null
          created_at: string
          customer_segments: Json
          differentiators: string[]
          extra_data: Json
          geographic_focus: string[]
          id: string
          intelligence_item_id: string
          maturity: string | null
          organization_id: string
          revenue_model: string | null
          service_lines: string[]
          value_proposition: string | null
        }
        Insert: {
          business_model?: string | null
          created_at?: string
          customer_segments?: Json
          differentiators?: string[]
          extra_data?: Json
          geographic_focus?: string[]
          id?: string
          intelligence_item_id: string
          maturity?: string | null
          organization_id: string
          revenue_model?: string | null
          service_lines?: string[]
          value_proposition?: string | null
        }
        Update: {
          business_model?: string | null
          created_at?: string
          customer_segments?: Json
          differentiators?: string[]
          extra_data?: Json
          geographic_focus?: string[]
          id?: string
          intelligence_item_id?: string
          maturity?: string | null
          organization_id?: string
          revenue_model?: string | null
          service_lines?: string[]
          value_proposition?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_business_intelligence_organization_id_intelligence__fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_commercial_feedback: {
        Row: {
          client_name: string | null
          client_sector: string | null
          contract_end: string | null
          contract_start: string | null
          contract_value: number | null
          created_at: string
          currency_code: string | null
          id: string
          intelligence_item_id: string
          organization_id: string
          outcome: string | null
          programme_name: string | null
          signal_type: string
        }
        Insert: {
          client_name?: string | null
          client_sector?: string | null
          contract_end?: string | null
          contract_start?: string | null
          contract_value?: number | null
          created_at?: string
          currency_code?: string | null
          id?: string
          intelligence_item_id: string
          organization_id: string
          outcome?: string | null
          programme_name?: string | null
          signal_type: string
        }
        Update: {
          client_name?: string | null
          client_sector?: string | null
          contract_end?: string | null
          contract_start?: string | null
          contract_value?: number | null
          created_at?: string
          currency_code?: string | null
          id?: string
          intelligence_item_id?: string
          organization_id?: string
          outcome?: string | null
          programme_name?: string | null
          signal_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "pillar_commercial_feedback_organization_id_intelligence_it_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_consumer_sentiment: {
        Row: {
          created_at: string
          geography: string | null
          id: string
          intelligence_item_id: string
          observed_at: string | null
          organization_id: string
          platform: string | null
          sample_size: number | null
          sentiment_label: string
          sentiment_score: number | null
          service_line: string | null
          source_name: string | null
          theme: string | null
        }
        Insert: {
          created_at?: string
          geography?: string | null
          id?: string
          intelligence_item_id: string
          observed_at?: string | null
          organization_id: string
          platform?: string | null
          sample_size?: number | null
          sentiment_label: string
          sentiment_score?: number | null
          service_line?: string | null
          source_name?: string | null
          theme?: string | null
        }
        Update: {
          created_at?: string
          geography?: string | null
          id?: string
          intelligence_item_id?: string
          observed_at?: string | null
          organization_id?: string
          platform?: string | null
          sample_size?: number | null
          sentiment_label?: string
          sentiment_score?: number | null
          service_line?: string | null
          source_name?: string | null
          theme?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_consumer_sentiment_organization_id_intelligence_ite_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_corporate_intelligence: {
        Row: {
          competitor_id: string | null
          created_at: string
          dissolved_on: string | null
          entity_name: string
          entity_status: string
          entity_type: string
          id: string
          incorporated_on: string | null
          intelligence_item_id: string | null
          jurisdiction: string | null
          organization_id: string
          parent_entity_id: string | null
          registration_number: string | null
          source_id: string | null
          website: string | null
        }
        Insert: {
          competitor_id?: string | null
          created_at?: string
          dissolved_on?: string | null
          entity_name: string
          entity_status?: string
          entity_type: string
          id?: string
          incorporated_on?: string | null
          intelligence_item_id?: string | null
          jurisdiction?: string | null
          organization_id: string
          parent_entity_id?: string | null
          registration_number?: string | null
          source_id?: string | null
          website?: string | null
        }
        Update: {
          competitor_id?: string | null
          created_at?: string
          dissolved_on?: string | null
          entity_name?: string
          entity_status?: string
          entity_type?: string
          id?: string
          incorporated_on?: string | null
          intelligence_item_id?: string | null
          jurisdiction?: string | null
          organization_id?: string
          parent_entity_id?: string | null
          registration_number?: string | null
          source_id?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_corporate_intelligence_organization_id_competitor_i_fkey"
            columns: ["organization_id", "competitor_id"]
            isOneToOne: false
            referencedRelation: "competitors"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "pillar_corporate_intelligence_organization_id_intelligence_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: false
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "pillar_corporate_intelligence_organization_id_parent_entit_fkey"
            columns: ["organization_id", "parent_entity_id"]
            isOneToOne: false
            referencedRelation: "pillar_corporate_intelligence"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "pillar_corporate_intelligence_organization_id_source_id_fkey"
            columns: ["organization_id", "source_id"]
            isOneToOne: false
            referencedRelation: "intelligence_sources"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_digital_social_intelligence: {
        Row: {
          change_type: string | null
          channel_type: string
          created_at: string
          handle: string | null
          id: string
          intelligence_item_id: string
          observed_at: string | null
          organization_id: string
          platform_name: string | null
          technology_category: string | null
          technology_name: string | null
          url: string | null
          version: string | null
        }
        Insert: {
          change_type?: string | null
          channel_type: string
          created_at?: string
          handle?: string | null
          id?: string
          intelligence_item_id: string
          observed_at?: string | null
          organization_id: string
          platform_name?: string | null
          technology_category?: string | null
          technology_name?: string | null
          url?: string | null
          version?: string | null
        }
        Update: {
          change_type?: string | null
          channel_type?: string
          created_at?: string
          handle?: string | null
          id?: string
          intelligence_item_id?: string
          observed_at?: string | null
          organization_id?: string
          platform_name?: string | null
          technology_category?: string | null
          technology_name?: string | null
          url?: string | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_digital_social_intelli_organization_id_intelligence_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_financial_intelligence: {
        Row: {
          created_at: string
          currency_code: string | null
          fiscal_quarter: number | null
          fiscal_year: number | null
          id: string
          intelligence_item_id: string
          metric_code: string
          metric_name: string
          numeric_value: number | null
          organization_id: string
          period_end: string | null
          period_start: string | null
          period_type: string | null
          reported_at: string | null
          source_id: string | null
          text_value: string | null
          unit: string | null
        }
        Insert: {
          created_at?: string
          currency_code?: string | null
          fiscal_quarter?: number | null
          fiscal_year?: number | null
          id?: string
          intelligence_item_id: string
          metric_code: string
          metric_name: string
          numeric_value?: number | null
          organization_id: string
          period_end?: string | null
          period_start?: string | null
          period_type?: string | null
          reported_at?: string | null
          source_id?: string | null
          text_value?: string | null
          unit?: string | null
        }
        Update: {
          created_at?: string
          currency_code?: string | null
          fiscal_quarter?: number | null
          fiscal_year?: number | null
          id?: string
          intelligence_item_id?: string
          metric_code?: string
          metric_name?: string
          numeric_value?: number | null
          organization_id?: string
          period_end?: string | null
          period_start?: string | null
          period_type?: string | null
          reported_at?: string | null
          source_id?: string | null
          text_value?: string | null
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_financial_intelligence_organization_id_intelligence_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: false
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "pillar_financial_intelligence_organization_id_source_id_fkey"
            columns: ["organization_id", "source_id"]
            isOneToOne: false
            referencedRelation: "intelligence_sources"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_governance_intelligence: {
        Row: {
          appointed_on: string | null
          created_at: string
          departed_on: string | null
          id: string
          intelligence_item_id: string
          jurisdiction: string | null
          organization_id: string
          ownership_percent: number | null
          profile_url: string | null
          role_title: string | null
          subject_name: string
          subject_type: string
        }
        Insert: {
          appointed_on?: string | null
          created_at?: string
          departed_on?: string | null
          id?: string
          intelligence_item_id: string
          jurisdiction?: string | null
          organization_id: string
          ownership_percent?: number | null
          profile_url?: string | null
          role_title?: string | null
          subject_name: string
          subject_type?: string
        }
        Update: {
          appointed_on?: string | null
          created_at?: string
          departed_on?: string | null
          id?: string
          intelligence_item_id?: string
          jurisdiction?: string | null
          organization_id?: string
          ownership_percent?: number | null
          profile_url?: string | null
          role_title?: string | null
          subject_name?: string
          subject_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "pillar_governance_intelligenc_organization_id_intelligence_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_ma_intelligence: {
        Row: {
          acquirer_name: string | null
          announced_at: string | null
          completed_at: string | null
          created_at: string
          currency_code: string | null
          deal_status: string
          deal_type: string
          deal_value: number | null
          id: string
          intelligence_item_id: string
          organization_id: string
          target_domain: string | null
          target_name: string | null
        }
        Insert: {
          acquirer_name?: string | null
          announced_at?: string | null
          completed_at?: string | null
          created_at?: string
          currency_code?: string | null
          deal_status?: string
          deal_type: string
          deal_value?: number | null
          id?: string
          intelligence_item_id: string
          organization_id: string
          target_domain?: string | null
          target_name?: string | null
        }
        Update: {
          acquirer_name?: string | null
          announced_at?: string | null
          completed_at?: string | null
          created_at?: string
          currency_code?: string | null
          deal_status?: string
          deal_type?: string
          deal_value?: number | null
          id?: string
          intelligence_item_id?: string
          organization_id?: string
          target_domain?: string | null
          target_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_ma_intelligence_organization_id_intelligence_item_i_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_strategic_movement: {
        Row: {
          announced_at: string | null
          created_at: string
          effective_at: string | null
          entry_mode: string | null
          id: string
          intelligence_item_id: string
          movement_type: string
          organization_id: string
          origin_market: string | null
          partner_name: string | null
          service_line: string | null
          target_market: string | null
        }
        Insert: {
          announced_at?: string | null
          created_at?: string
          effective_at?: string | null
          entry_mode?: string | null
          id?: string
          intelligence_item_id: string
          movement_type: string
          organization_id: string
          origin_market?: string | null
          partner_name?: string | null
          service_line?: string | null
          target_market?: string | null
        }
        Update: {
          announced_at?: string | null
          created_at?: string
          effective_at?: string | null
          entry_mode?: string | null
          id?: string
          intelligence_item_id?: string
          movement_type?: string
          organization_id?: string
          origin_market?: string | null
          partner_name?: string | null
          service_line?: string | null
          target_market?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pillar_strategic_movement_organization_id_intelligence_ite_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillar_threat_intelligence: {
        Row: {
          assessment: string | null
          created_at: string
          id: string
          impact: number
          intelligence_item_id: string
          likelihood: number
          mitigation: string | null
          organization_id: string
          owner_member_id: string | null
          review_due_at: string | null
          risk_score: number | null
          threat_type: string
        }
        Insert: {
          assessment?: string | null
          created_at?: string
          id?: string
          impact?: number
          intelligence_item_id: string
          likelihood?: number
          mitigation?: string | null
          organization_id: string
          owner_member_id?: string | null
          review_due_at?: string | null
          risk_score?: number | null
          threat_type: string
        }
        Update: {
          assessment?: string | null
          created_at?: string
          id?: string
          impact?: number
          intelligence_item_id?: string
          likelihood?: number
          mitigation?: string | null
          organization_id?: string
          owner_member_id?: string | null
          review_due_at?: string | null
          risk_score?: number | null
          threat_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "pillar_threat_intelligence_organization_id_intelligence_it_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: true
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "pillar_threat_intelligence_organization_id_owner_member_id_fkey"
            columns: ["organization_id", "owner_member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      pillars: {
        Row: {
          code: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          is_system: boolean
          name: string
          sort_order: number
        }
        Insert: {
          code: string
          created_at?: string
          description: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          name: string
          sort_order: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          last_seen_at: string | null
          timezone: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          last_seen_at?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          last_seen_at?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_members: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          member_id: string
          organization_id: string
          project_id: string
          project_role: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          member_id: string
          organization_id: string
          project_id: string
          project_role?: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          member_id?: string
          organization_id?: string
          project_id?: string
          project_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_organization_id_member_id_fkey"
            columns: ["organization_id", "member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "project_members_organization_id_project_id_fkey"
            columns: ["organization_id", "project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      projects: {
        Row: {
          completed_at: string | null
          configuration: Json
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          name: string
          organization_id: string
          owner_member_id: string | null
          priority: string
          start_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          configuration?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          name: string
          organization_id: string
          owner_member_id?: string | null
          priority?: string
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          configuration?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          name?: string
          organization_id?: string
          owner_member_id?: string | null
          priority?: string
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_organization_id_owner_member_id_fkey"
            columns: ["organization_id", "owner_member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      role_delegation_rules: {
        Row: {
          can_assign: boolean
          can_invite: boolean
          can_manage: boolean
          created_at: string
          grantor_role_id: string
          id: string
          organization_id: string
          target_role_id: string
        }
        Insert: {
          can_assign?: boolean
          can_invite?: boolean
          can_manage?: boolean
          created_at?: string
          grantor_role_id: string
          id?: string
          organization_id: string
          target_role_id: string
        }
        Update: {
          can_assign?: boolean
          can_invite?: boolean
          can_manage?: boolean
          created_at?: string
          grantor_role_id?: string
          id?: string
          organization_id?: string
          target_role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_delegation_rules_organization_id_grantor_role_id_fkey"
            columns: ["organization_id", "grantor_role_id"]
            isOneToOne: false
            referencedRelation: "workspace_roles"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "role_delegation_rules_organization_id_target_role_id_fkey"
            columns: ["organization_id", "target_role_id"]
            isOneToOne: false
            referencedRelation: "workspace_roles"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      role_delegation_templates: {
        Row: {
          can_assign: boolean
          can_invite: boolean
          can_manage: boolean
          grantor_role_code: string
          target_role_code: string
        }
        Insert: {
          can_assign?: boolean
          can_invite?: boolean
          can_manage?: boolean
          grantor_role_code: string
          target_role_code: string
        }
        Update: {
          can_assign?: boolean
          can_invite?: boolean
          can_manage?: boolean
          grantor_role_code?: string
          target_role_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_delegation_templates_grantor_role_code_fkey"
            columns: ["grantor_role_code"]
            isOneToOne: false
            referencedRelation: "role_templates"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "role_delegation_templates_target_role_code_fkey"
            columns: ["target_role_code"]
            isOneToOne: false
            referencedRelation: "role_templates"
            referencedColumns: ["code"]
          },
        ]
      }
      role_permission_templates: {
        Row: {
          permission_code: string
          role_code: string
        }
        Insert: {
          permission_code: string
          role_code: string
        }
        Update: {
          permission_code?: string
          role_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permission_templates_permission_code_fkey"
            columns: ["permission_code"]
            isOneToOne: false
            referencedRelation: "permission_catalog"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "role_permission_templates_role_code_fkey"
            columns: ["role_code"]
            isOneToOne: false
            referencedRelation: "role_templates"
            referencedColumns: ["code"]
          },
        ]
      }
      role_pillar_templates: {
        Row: {
          access_level: string
          pillar_id: string
          role_code: string
        }
        Insert: {
          access_level: string
          pillar_id: string
          role_code: string
        }
        Update: {
          access_level?: string
          pillar_id?: string
          role_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_pillar_templates_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_pillar_templates_role_code_fkey"
            columns: ["role_code"]
            isOneToOne: false
            referencedRelation: "role_templates"
            referencedColumns: ["code"]
          },
        ]
      }
      role_preference_templates: {
        Row: {
          dashboard_settings: Json
          default_date_window: string
          filter_settings: Json
          locale: string
          notification_settings: Json
          priority_settings: Json
          role_code: string
          theme: string
          updated_at: string
        }
        Insert: {
          dashboard_settings?: Json
          default_date_window?: string
          filter_settings?: Json
          locale?: string
          notification_settings?: Json
          priority_settings?: Json
          role_code: string
          theme: string
          updated_at?: string
        }
        Update: {
          dashboard_settings?: Json
          default_date_window?: string
          filter_settings?: Json
          locale?: string
          notification_settings?: Json
          priority_settings?: Json
          role_code?: string
          theme?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_preference_templates_role_code_fkey"
            columns: ["role_code"]
            isOneToOne: true
            referencedRelation: "role_templates"
            referencedColumns: ["code"]
          },
        ]
      }
      role_templates: {
        Row: {
          code: string
          description: string
          hierarchy_level: number
          is_executive: boolean
          name: string
          sort_order: number
        }
        Insert: {
          code: string
          description?: string
          hierarchy_level?: number
          is_executive?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          code?: string
          description?: string
          hierarchy_level?: number
          is_executive?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      saved_views: {
        Row: {
          created_at: string
          filters: Json
          id: string
          is_shared: boolean
          name: string
          organization_id: string
          updated_at: string
          user_id: string
          view_type: string
        }
        Insert: {
          created_at?: string
          filters?: Json
          id?: string
          is_shared?: boolean
          name: string
          organization_id: string
          updated_at?: string
          user_id: string
          view_type?: string
        }
        Update: {
          created_at?: string
          filters?: Json
          id?: string
          is_shared?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
          user_id?: string
          view_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_views_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          attachments: Json
          author_member_id: string | null
          body: string
          created_at: string
          id: string
          organization_id: string
          task_id: string
          updated_at: string
        }
        Insert: {
          attachments?: Json
          author_member_id?: string | null
          body: string
          created_at?: string
          id?: string
          organization_id: string
          task_id: string
          updated_at?: string
        }
        Update: {
          attachments?: Json
          author_member_id?: string | null
          body?: string
          created_at?: string
          id?: string
          organization_id?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_organization_id_author_member_id_fkey"
            columns: ["organization_id", "author_member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "task_comments_organization_id_task_id_fkey"
            columns: ["organization_id", "task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to_member_id: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_at: string | null
          id: string
          intelligence_item_id: string | null
          labels: string[]
          metadata: Json
          organization_id: string
          priority: string
          project_id: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to_member_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          intelligence_item_id?: string | null
          labels?: string[]
          metadata?: Json
          organization_id: string
          priority?: string
          project_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to_member_id?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          intelligence_item_id?: string | null
          labels?: string[]
          metadata?: Json
          organization_id?: string
          priority?: string
          project_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_organization_id_assigned_to_member_id_fkey"
            columns: ["organization_id", "assigned_to_member_id"]
            isOneToOne: false
            referencedRelation: "organization_members"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "tasks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_organization_id_intelligence_item_id_fkey"
            columns: ["organization_id", "intelligence_item_id"]
            isOneToOne: false
            referencedRelation: "intelligence_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "tasks_organization_id_project_id_fkey"
            columns: ["organization_id", "project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          default_organization_id: string | null
          preferences: Json
          theme_override: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          default_organization_id?: string | null
          preferences?: Json
          theme_override?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          default_organization_id?: string | null
          preferences?: Json
          theme_override?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_default_organization_id_fkey"
            columns: ["default_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_integrations: {
        Row: {
          created_at: string
          created_by: string | null
          display_name: string
          id: string
          last_error: string | null
          last_sync_at: string | null
          organization_id: string
          provider: string
          public_configuration: Json
          secret_reference: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          display_name: string
          id?: string
          last_error?: string | null
          last_sync_at?: string | null
          organization_id: string
          provider: string
          public_configuration?: Json
          secret_reference?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          display_name?: string
          id?: string
          last_error?: string | null
          last_sync_at?: string | null
          organization_id?: string
          provider?: string
          public_configuration?: Json
          secret_reference?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          organization_id: string
          pillar_access: Json
          role_id: string
          status: string
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          organization_id: string
          pillar_access?: Json
          role_id: string
          status?: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          organization_id?: string
          pillar_access?: Json
          role_id?: string
          status?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invitations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_invitations_organization_id_role_id_fkey"
            columns: ["organization_id", "role_id"]
            isOneToOne: false
            referencedRelation: "workspace_roles"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      workspace_pillars: {
        Row: {
          configuration: Json
          created_at: string
          enabled: boolean
          id: string
          organization_id: string
          pillar_id: string
          updated_at: string
        }
        Insert: {
          configuration?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id: string
          pillar_id: string
          updated_at?: string
        }
        Update: {
          configuration?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          organization_id?: string
          pillar_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_pillars_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_pillars_pillar_id_fkey"
            columns: ["pillar_id"]
            isOneToOne: false
            referencedRelation: "pillars"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_role_permissions: {
        Row: {
          created_at: string
          granted: boolean
          id: string
          organization_id: string
          permission_code: string
          role_id: string
        }
        Insert: {
          created_at?: string
          granted?: boolean
          id?: string
          organization_id: string
          permission_code: string
          role_id: string
        }
        Update: {
          created_at?: string
          granted?: boolean
          id?: string
          organization_id?: string
          permission_code?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_role_permissions_organization_id_role_id_fkey"
            columns: ["organization_id", "role_id"]
            isOneToOne: false
            referencedRelation: "workspace_roles"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "workspace_role_permissions_permission_code_fkey"
            columns: ["permission_code"]
            isOneToOne: false
            referencedRelation: "permission_catalog"
            referencedColumns: ["code"]
          },
        ]
      }
      workspace_role_preferences: {
        Row: {
          additional_settings: Json
          created_at: string
          dashboard_settings: Json
          default_date_window: string
          filter_settings: Json
          id: string
          locale: string
          notification_settings: Json
          organization_id: string
          priority_settings: Json
          role_id: string
          theme: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          additional_settings?: Json
          created_at?: string
          dashboard_settings?: Json
          default_date_window?: string
          filter_settings?: Json
          id?: string
          locale?: string
          notification_settings?: Json
          organization_id: string
          priority_settings?: Json
          role_id: string
          theme?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          additional_settings?: Json
          created_at?: string
          dashboard_settings?: Json
          default_date_window?: string
          filter_settings?: Json
          id?: string
          locale?: string
          notification_settings?: Json
          organization_id?: string
          priority_settings?: Json
          role_id?: string
          theme?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workspace_role_preferences_organization_id_role_id_fkey"
            columns: ["organization_id", "role_id"]
            isOneToOne: true
            referencedRelation: "workspace_roles"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      workspace_roles: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string
          hierarchy_level: number
          id: string
          is_executive: boolean
          is_system: boolean
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string
          hierarchy_level?: number
          id?: string
          is_executive?: boolean
          is_system?: boolean
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string
          hierarchy_level?: number
          id?: string
          is_executive?: boolean
          is_system?: boolean
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_roles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_settings: {
        Row: {
          created_at: string
          default_date_window: string
          geographies: Json
          locale: string
          notification_settings: Json
          organization_id: string
          priority_settings: Json
          service_lines: Json
          theme: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          default_date_window?: string
          geographies?: Json
          locale?: string
          notification_settings?: Json
          organization_id: string
          priority_settings?: Json
          service_lines?: Json
          theme?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          default_date_window?: string
          geographies?: Json
          locale?: string
          notification_settings?: Json
          organization_id?: string
          priority_settings?: Json
          service_lines?: Json
          theme?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workspace_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_provisioned_workspace: {
        Args: { p_claim_token: string; p_organization_id: string }
        Returns: string
      }
      create_workspace_for_current_user: {
        Args: { p_name: string; p_slug: string }
        Returns: string
      }
      get_my_workspace_preferences: {
        Args: { p_organization_id: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
