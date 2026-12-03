// Typed synthetic scenario model. Everything here is SIMULATED. Shapes mirror docs/DATABASE_SCHEMA.md where a
// column exists; fields marked `gap` are not in the approved data model yet (see docs/design/PAGE_INVENTORY.md).

export type Severity = "critical" | "warning" | "advisory" | "info";
export type AlertStatus = "draft" | "active" | "advisory" | "past" | "expired";
export type RequestStatus = "received" | "under_review" | "verified" | "assigned" | "resolved" | "rejected";
export type Verification = "unverified" | "verified" | "rejected";
export type SyncState = "saved" | "pending" | "failed" | "conflict" | "received" | "verified";
export type AssignmentStatus = "proposed" | "accepted" | "en_route" | "completed" | "declined";
export type AssistanceStatus = "reported" | "assessed" | "verified" | "assistance_planned" | "delivered";

export interface Area {
  id: string;
  name: string;
  severity: "low" | "moderate" | "high";
}

export interface FloodAlert {
  id: string;
  title: string;
  severity: Severity;
  status: AlertStatus;
  areaId: string;
  source: string; // issuing authority
  publishedAt: string | null;
  expiresAt: string | null; // gap: no expires_at column yet
  updatedAt: string;
  body: string;
  instructions: string[];
  shelterIds: string[];
  verification: Verification;
}

export interface Shelter {
  id: string;
  name: string;
  areaId: string;
  capacity: number;
  occupancy: number;
  distanceKm: number; // simulated; real distance needs device location
  verification: Verification;
  operational: "open" | "near_full" | "full" | "closed";
  updatedAt: string;
  facilities: string[];
  accessibility: string[];
  contact: string; // authorized contact (synthetic)
  pos: [number, number]; // [lat, lon] WGS84 (synthetic scenario placement near real Sindh places)
}

export interface TimelineEntry {
  at: string;
  label: string;
  by: string;
  note?: string;
}

export interface HelpRequest {
  id: string; // REQ-###
  ownerId: string;
  category: string; // gap
  location: string; // gap
  areaId: string;
  description: string;
  people: number; // gap
  priority: "high" | "medium" | "low"; // gap (government triage)
  status: RequestStatus;
  verification: Verification;
  evidence: boolean; // evidence upload is deferred in MVP; always false for new items
  createdAt: string;
  updatedAt: string;
  sync: SyncState;
  timeline: TimelineEntry[];
  decisionNote?: string;
  clarification?: string;
}

export interface OutboxItem {
  id: string; // client idempotency key
  kind: "help" | "damage";
  title: string;
  savedAt: string;
  state: SyncState;
  attempts: number;
  error?: string;
  conflictNote?: string;
  serverId?: string;
  ackedAt?: string;
}

export interface DamageReport {
  id: string; // DMG-###
  ownerId: string;
  category: string;
  areaId: string;
  location: string;
  description: string;
  createdAt: string;
  verification: Verification;
  needId?: string;
}

export interface Need {
  id: string; // NEED-###
  title: string;
  type: "relief" | "recovery";
  areaId: string;
  description: string;
  verification: Verification;
  assistance: AssistanceStatus;
  updatedAt: string;
  sourceReportId?: string;
}

export interface Team {
  id: string;
  name: string;
  orgId: string;
  members: number;
  available: boolean;
}

export interface Assignment {
  id: string; // RS-###
  requestId: string | null;
  incidentId: string;
  areaId: string;
  teamId: string;
  priority: "high" | "medium" | "low";
  status: AssignmentStatus;
  instructions: string;
  resourcesNeeded: string[];
  createdAt: string;
  updatedAt: string;
  authorizedBy: string; // human decision (TS-4)
  timeline: TimelineEntry[];
}

export interface Resource {
  id: string;
  label: string;
  kind: "vehicle" | "supply" | "volunteer";
  orgId: string;
  total: number;
  allocated: number;
  status: "available" | "deployed" | "unavailable";
  history: { at: string; note: string }[];
}

export interface Organization {
  id: string;
  name: string;
  kind: "government_agency" | "rescue_team" | "ngo";
  teams: number;
  activeOperations: number;
  status: "available" | "engaged" | "standby";
  contact: string;
}

export interface Distribution {
  id: string;
  needId: string;
  pledgeLabel: string | null;
  orgId: string;
  quantity: string;
  status: "planned" | "in_transit" | "delivered";
  updatedAt: string;
}

export interface Incident {
  id: string;
  name: string;
  areaIds: string[];
  severity: "high" | "moderate" | "low";
  status: "active" | "responding" | "monitoring" | "resolved";
  startedAt: string;
  summary: string;
}

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  entity: string;
  detail: string;
}

export interface AppNotification {
  id: string;
  portal: "citizen" | "government";
  kind: "alert" | "request" | "recovery" | "verification" | "assignment" | "warning" | "incident";
  title: string;
  body: string;
  at: string;
  read: boolean;
  href?: string;
}

export interface Scenario {
  now: string;
  incident: Incident; // the single active incident (MVP)
  incidents: Incident[]; // active + historical, for the incident table
  areas: Area[];
  alerts: FloodAlert[];
  shelters: Shelter[];
  requests: HelpRequest[];
  damage: DamageReport[];
  needs: Need[];
  teams: Team[];
  assignments: Assignment[];
  resources: Resource[];
  orgs: Organization[];
  distributions: Distribution[];
  audit: AuditEvent[];
  notifications: AppNotification[];
}
