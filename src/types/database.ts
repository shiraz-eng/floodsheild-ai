// Database types for the `public` schema, condensed from `generate_typescript_types` run against the dev project
// (floodshield-dev) on 2026-12-02 after migrations 0001-0006, then hand-extended for the Phase 6 migrations 0007-0008 (account
// status, memberships lifecycle, access_requests, audit outcome). Those 0007-0008 additions are NOT yet regenerated from a live
// database (the migrations are not applied remotely yet): regenerate with the Supabase CLI or MCP after applying them and replace
// this file. Contains enums and row shapes only; Insert/Update/Relationships are omitted.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export const Constants = {
  public: {
    Enums: {
      access_request_status: ["pending", "approved", "rejected", "withdrawn"],
      account_status: ["pending", "approved", "rejected", "suspended", "revoked"],
      app_role: ["citizen", "government", "rescue_ngo", "donor"],
      assignment_status: ["proposed", "accepted", "en_route", "completed", "declined"],
      assistance_status: ["reported", "assessed", "verified", "assistance_planned", "delivered"],
      distribution_status: ["planned", "in_transit", "delivered"],
      fallback_reason: ["no_key", "timeout", "rate_limit", "provider_error", "invalid_output", "offline"],
      incident_status: ["active", "closed"],
      membership_status: ["active", "suspended", "revoked"],
      need_type: ["relief", "recovery"],
      org_kind: ["government_agency", "rescue_team", "ngo"],
      org_role: ["member", "coordinator"],
      planner_mode: ["ai", "fallback"],
      pledge_status: ["pledged", "acknowledged", "fulfilled", "withdrawn"],
      request_status: ["pending", "received", "under_review", "verified", "assigned", "resolved"],
      resource_kind: ["volunteer", "vehicle", "supply"],
      resource_status: ["available", "deployed", "unavailable"],
      severity_level: ["low", "moderate", "high"],
      verification_status: ["unverified", "verified", "rejected"],
    },
  },
} as const;

type EnumName = keyof typeof Constants.public.Enums;
export type DbEnum<N extends EnumName> = (typeof Constants.public.Enums)[N][number];

interface Sim { simulated: boolean }
type Iso = string;

export interface DbRows {
  profiles: Sim & {
    id: string; role: DbEnum<"app_role">; display_name: string; home_area_id: string | null;
    account_status: DbEnum<"account_status">; status_reason: string | null; status_changed_by: string | null; status_changed_at: Iso | null;
    role_granted_by: string | null; role_granted_at: Iso | null; created_at: Iso; updated_at: Iso;
  };
  organizations: Sim & { id: string; name: string; kind: DbEnum<"org_kind"> };
  memberships: Sim & {
    profile_id: string; organization_id: string; org_role: DbEnum<"org_role">; status: DbEnum<"membership_status">;
    approved_by: string | null; approved_at: Iso | null; updated_at: Iso;
  };
  access_requests: Sim & {
    id: string; user_id: string; requested_role: DbEnum<"app_role">; organization_id: string; applicant_name: string; organization_name: string;
    justification: string; status: DbEnum<"access_request_status">; decided_by: string | null; decided_at: Iso | null; decision_note: string | null; created_at: Iso;
  };
  incidents: Sim & { id: string; name: string; status: DbEnum<"incident_status">; started_at: Iso };
  affected_areas: Sim & { id: string; incident_id: string; name: string; geojson: Json; severity: DbEnum<"severity_level"> };
  alerts: Sim & {
    id: string; incident_id: string; title: string; body: string; location: string; source: string; status: string;
    verification_status: DbEnum<"verification_status">; published_at: Iso | null; updated_at: Iso; created_by: string | null;
    affected_area_id: string | null; verified_by: string | null; verified_at: Iso | null;
  };
  shelters: Sim & {
    id: string; incident_id: string; name: string; location: string; capacity: number; occupancy: number;
    verification_status: DbEnum<"verification_status">; updated_at: Iso; organization_id: string | null; verified_by: string | null; verified_at: Iso | null;
  };
  help_requests: Sim & {
    id: string; incident_id: string; requester_id: string; idempotency_key: string; description: string; contact_info: string | null;
    status: DbEnum<"request_status">; verification_status: DbEnum<"verification_status">; created_at: Iso; updated_at: Iso;
    client_created_at: Iso | null; received_at: Iso; area_id: string | null; verified_by: string | null; verified_at: Iso | null;
  };
  damage_reports: Sim & {
    id: string; incident_id: string; reporter_id: string; idempotency_key: string; category: string; description: string; location: string;
    contact_info: string | null; verification_status: DbEnum<"verification_status">; created_at: Iso; client_created_at: Iso | null;
    received_at: Iso; area_id: string | null; verified_by: string | null; verified_at: Iso | null;
  };
  needs: Sim & {
    id: string; incident_id: string; type: DbEnum<"need_type">; title: string; description: string; area: string; source_report_id: string | null;
    verification_status: DbEnum<"verification_status">; assistance_status: DbEnum<"assistance_status">; updated_at: Iso;
    area_id: string | null; verified_by: string | null; verified_at: Iso | null; created_by: string | null;
  };
  pledges: Sim & { id: string; need_id: string; donor_id: string; amount_label: string; created_at: Iso; status: DbEnum<"pledge_status">; updated_at: Iso };
  assistance_updates: Sim & { id: string; need_id: string; status: DbEnum<"assistance_status">; note: string; created_by: string | null; created_at: Iso };
  rescue_assignments: Sim & {
    id: string; help_request_id: string; organization_id: string; assigned_by: string; status: DbEnum<"assignment_status">;
    note: string | null; created_at: Iso; updated_at: Iso;
  };
  resources: Sim & { id: string; organization_id: string; kind: DbEnum<"resource_kind">; label: string; quantity: number; status: DbEnum<"resource_status">; updated_at: Iso };
  distributions: Sim & {
    id: string; need_id: string; pledge_id: string | null; organization_id: string; quantity_label: string;
    status: DbEnum<"distribution_status">; delivered_at: Iso | null; created_by: string | null; created_at: Iso;
  };
  planner_runs: Sim & {
    id: string; incident_id: string; requested_by: string; role_view: DbEnum<"app_role">; mode: DbEnum<"planner_mode">;
    fallback_reason: DbEnum<"fallback_reason"> | null; provider: string | null; model: string | null; context_hash: string | null;
    input_record_ids: string[]; output: Json; latency_ms: number | null; created_at: Iso;
  };
  audit_events: Sim & {
    id: string; actor_id: string | null; action: string; entity_type: string; entity_id: string | null; before: Json | null; after: Json | null; created_at: Iso;
    outcome: "success" | "denied" | "failure"; organization_id: string | null;
  };
}
