"use client";
// Prototype-only client store (no network, no Supabase). All behavior is SIMULATED. Persists to localStorage when
// available so a citizen action in one tab is visible to the Government portal in the same browser.
import { useSyncExternalStore } from "react";
import { DEMO_CITIZEN_ID, scenario } from "@/data/demo/scenario";
import type {
  Assignment,
  AssignmentStatus,
  AuditEvent,
  DamageReport,
  FloodAlert,
  HelpRequest,
  OutboxItem,
  Scenario,
  Severity,
} from "@/types/domain";

export type Connectivity = "online" | "offline";
export type SyncSim = "ok" | "error" | "conflict";

export interface ProtoState {
  data: Scenario;
  outbox: OutboxItem[];
  connectivity: Connectivity;
  syncSim: SyncSim;
  hydrated: boolean;
}

const KEY = "fs-app-v1";
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const initial = (): ProtoState => ({ data: clone(scenario), outbox: [], connectivity: "online", syncSim: "ok", hydrated: false });

let state: ProtoState = initial();
const serverState = state;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function persist() {
  try {
    const { hydrated: _h, ...rest } = state;
    void _h;
    localStorage.setItem(KEY, JSON.stringify(rest));
  } catch {
    /* storage unavailable: prototype keeps working in memory */
  }
}
function set(next: Partial<ProtoState>) {
  state = { ...state, ...next };
  persist();
  emit();
}
const nowIso = () => new Date().toISOString();
const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()).slice(2));

export function hydrate() {
  if (state.hydrated) return;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...initial(), ...(JSON.parse(raw) as Partial<ProtoState>), hydrated: true };
    else state = { ...state, hydrated: true };
  } catch {
    state = { ...state, hydrated: true };
  }
  emit();
}

export function resetScenario() {
  state = { ...initial(), hydrated: true };
  persist();
  emit();
}

/** Non-React read access to the current snapshot (used by tests and non-component code). */
export const getProtoState = (): ProtoState => state;

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/**
 * Select derived data from the store. The store snapshot is subscribed to; the selector result is memoized per
 * snapshot (so selectors may build new arrays without causing render loops). Pass `deps` for any props the
 * selector closes over (e.g. an id).
 */
export function useProto<T>(sel: (s: ProtoState) => T, deps: readonly unknown[] = []): T {
  return useSyncExternalStore(
    subscribe,
    () => select(state, sel, deps),
    () => select(serverState, sel, deps),
  );
}

// Selector results are cached per store snapshot so derived arrays keep a stable identity between renders.
const selectCache = new WeakMap<ProtoState, Map<string, unknown>>();
function select<T>(snap: ProtoState, sel: (s: ProtoState) => T, deps: readonly unknown[]): T {
  let m = selectCache.get(snap);
  if (!m) selectCache.set(snap, (m = new Map()));
  const key = `${sel.toString()}|${JSON.stringify(deps)}`;
  if (!m.has(key)) m.set(key, sel(snap));
  return m.get(key) as T;
}

// ---- helpers -------------------------------------------------------------------------------------------------
const nextId = (prefix: string, ids: string[], pad = 3) => {
  const max = ids.map((i) => Number(i.replace(/\D/g, ""))).reduce((a, b) => Math.max(a, b), 0);
  return `${prefix}-${String(max + 1).padStart(pad, "0")}`;
};
function audit(e: Omit<AuditEvent, "id" | "at">): AuditEvent[] {
  return [{ ...e, id: `AU-${state.data.audit.length + 1}`, at: nowIso() }, ...state.data.audit];
}

// ---- connectivity & sync -------------------------------------------------------------------------------------
export const setConnectivity = (c: Connectivity) => {
  set({ connectivity: c });
  if (c === "online") syncOutbox();
};
export const setSyncSim = (s: SyncSim) => set({ syncSim: s });

export interface NewReport {
  kind: "help" | "damage";
  category: string;
  areaId: string;
  location: string;
  description: string;
  people: number;
}

/** Citizen submits a report. It is saved on device first; it is never shown as "received" until the simulated server ack. */
export function submitReport(r: NewReport): string {
  const id = uid();
  const item: OutboxItem = {
    id,
    kind: r.kind,
    title: `${r.category}: ${r.location}`.slice(0, 80),
    savedAt: nowIso(),
    state: "saved",
    attempts: 0,
  };
  pendingPayloads.set(id, r);
  set({ outbox: [item, ...state.outbox] });
  if (state.connectivity === "online") syncOutbox();
  return id;
}
const pendingPayloads = new Map<string, NewReport>();

const patchItem = (id: string, patch: Partial<OutboxItem>) =>
  set({ outbox: state.outbox.map((o) => (o.id === id ? { ...o, ...patch } : o)) });

/** Simulated delivery. Ack after ~900 ms; behavior depends on the "syncSim" switch (ok/error/conflict). */
export function syncOutbox(only?: string) {
  if (state.connectivity === "offline") return;
  for (const o of state.outbox.filter((x) => (only ? x.id === only : x.state === "saved" || x.state === "pending"))) {
    patchItem(o.id, { state: "pending", attempts: o.attempts + 1, error: undefined });
    setTimeout(() => ack(o.id), 900);
  }
}
function ack(id: string) {
  const o = state.outbox.find((x) => x.id === id);
  if (!o || o.state !== "pending") return;
  if (state.connectivity === "offline") return patchItem(id, { state: "saved" });
  if (state.syncSim === "error")
    return patchItem(id, { state: "failed", error: "Simulated server error (HTTP 503). Nothing was received." });
  if (state.syncSim === "conflict")
    return patchItem(id, { state: "conflict", conflictNote: "A similar report already exists on the server (simulated)." });
  const p = pendingPayloads.get(id);
  const ackedAt = nowIso();
  if (o.kind === "help" && p) {
    const reqId = nextId(
      "REQ",
      state.data.requests.map((r) => r.id),
    );
    const req: HelpRequest = {
      id: reqId,
      ownerId: DEMO_CITIZEN_ID,
      category: p.category,
      location: p.location,
      areaId: p.areaId,
      description: p.description,
      people: p.people,
      priority: "medium",
      status: "received",
      verification: "unverified",
      evidence: false,
      createdAt: ackedAt,
      updatedAt: ackedAt,
      sync: "received",
      timeline: [{ at: ackedAt, label: "Received by server (simulated acknowledgment)", by: "System" }],
    };
    set({
      data: {
        ...state.data,
        requests: [req, ...state.data.requests],
        audit: audit({ actor: "System", action: "help_requests.insert", entity: reqId, detail: "received from citizen (simulated)" }),
      },
    });
    patchItem(id, { state: "received", serverId: reqId, ackedAt });
  } else if (p) {
    const dmgId = nextId(
      "DMG",
      state.data.damage.map((d) => d.id),
    );
    const d: DamageReport = {
      id: dmgId,
      ownerId: DEMO_CITIZEN_ID,
      category: p.category,
      areaId: p.areaId,
      location: p.location,
      description: p.description,
      createdAt: ackedAt,
      verification: "unverified",
    };
    set({ data: { ...state.data, damage: [d, ...state.data.damage] } });
    patchItem(id, { state: "received", serverId: dmgId, ackedAt });
  } else {
    patchItem(id, { state: "received", ackedAt });
  }
}
export const retryItem = (id: string) => syncOutbox(id);
export const resolveConflict = (id: string, keep: "server" | "discard") => {
  if (keep === "discard") return set({ outbox: state.outbox.filter((o) => o.id !== id) });
  patchItem(id, { state: "received", conflictNote: undefined, ackedAt: nowIso(), serverId: "existing server record" });
};
export const discardItem = (id: string) => set({ outbox: state.outbox.filter((o) => o.id !== id) });

// ---- government actions --------------------------------------------------------------------------------------
export function verifyRequest(id: string, decision: "verify" | "reject" | "clarify", note: string) {
  const at = nowIso();
  const requests = state.data.requests.map((r): HelpRequest => {
    if (r.id !== id) return r;
    if (decision === "verify")
      return {
        ...r,
        verification: "verified",
        status: r.status === "received" || r.status === "under_review" ? "verified" : r.status,
        decisionNote: note,
        updatedAt: at,
        sync: "verified",
        timeline: [...r.timeline, { at, label: "Verified", by: "Government verifier", note }],
      };
    if (decision === "reject")
      return {
        ...r,
        verification: "rejected",
        status: "rejected",
        decisionNote: note,
        updatedAt: at,
        timeline: [...r.timeline, { at, label: "Rejected", by: "Government verifier", note }],
      };
    return {
      ...r,
      status: "under_review",
      clarification: note,
      updatedAt: at,
      timeline: [...r.timeline, { at, label: "Clarification requested", by: "Government verifier", note }],
    };
  });
  set({
    data: {
      ...state.data,
      requests,
      audit: audit({
        actor: "Government verifier",
        action: "help_requests.update",
        entity: id,
        detail: `decision: ${decision}${note ? ` (${note})` : ""}`,
      }),
    },
  });
}

export function createAssignment(a: {
  requestId: string | null;
  teamId: string;
  priority: "high" | "medium" | "low";
  instructions: string;
  resources: string[];
  areaId: string;
}) {
  const at = nowIso();
  const id = nextId(
    "RS",
    state.data.assignments.map((x) => x.id),
  );
  const asg: Assignment = {
    id,
    requestId: a.requestId,
    incidentId: state.data.incident.id,
    areaId: a.areaId,
    teamId: a.teamId,
    priority: a.priority,
    status: "proposed",
    instructions: a.instructions,
    resourcesNeeded: a.resources,
    createdAt: at,
    updatedAt: at,
    authorizedBy: "Government coordinator (simulated human authorization)",
    timeline: [{ at, label: "Assignment authorized by a human coordinator", by: "Government coordinator" }],
  };
  set({
    data: {
      ...state.data,
      assignments: [asg, ...state.data.assignments],
      teams: state.data.teams.map((t) => (t.id === a.teamId ? { ...t, available: false } : t)),
      requests: state.data.requests.map((r) =>
        r.id === a.requestId
          ? {
              ...r,
              status: "assigned",
              updatedAt: at,
              timeline: [
                ...r.timeline,
                { at, label: `Assigned (${id})`, by: "Government coordinator", note: "Response is not guaranteed in a fixed time." },
              ],
            }
          : r,
      ),
      audit: audit({
        actor: "Government coordinator",
        action: "rescue_assignments.insert",
        entity: id,
        detail: `assigned ${a.teamId}${a.requestId ? ` to ${a.requestId}` : ""}`,
      }),
    },
  });
  return id;
}
export function setAssignmentStatus(id: string, status: AssignmentStatus) {
  const at = nowIso();
  const target = state.data.assignments.find((x) => x.id === id);
  set({
    data: {
      ...state.data,
      assignments: state.data.assignments.map((x) =>
        x.id === id
          ? {
              ...x,
              status,
              updatedAt: at,
              timeline: [...x.timeline, { at, label: `Status: ${status.replace("_", " ")}`, by: "Government coordinator" }],
            }
          : x,
      ),
      requests:
        status === "completed"
          ? state.data.requests.map((r) => (r.id === target?.requestId ? { ...r, status: "resolved", updatedAt: at } : r))
          : state.data.requests,
      teams:
        status === "completed" || status === "declined"
          ? state.data.teams.map((t) => (t.id === target?.teamId ? { ...t, available: true } : t))
          : state.data.teams,
      audit: audit({ actor: "Government coordinator", action: "rescue_assignments.update", entity: id, detail: `status → ${status}` }),
    },
  });
}

export function updateShelterOccupancy(id: string, occupancy: number): string | null {
  const s = state.data.shelters.find((x) => x.id === id);
  if (!s) return "Shelter not found.";
  if (!Number.isInteger(occupancy) || occupancy < 0) return "Occupancy must be a whole number, 0 or more.";
  if (occupancy > s.capacity) return `Occupancy cannot exceed capacity (${s.capacity}).`;
  const operational = occupancy >= s.capacity ? "full" : occupancy / s.capacity >= 0.9 ? "near_full" : "open";
  set({
    data: {
      ...state.data,
      shelters: state.data.shelters.map((x) =>
        x.id === id ? { ...x, occupancy, operational: x.operational === "closed" ? "closed" : operational, updatedAt: nowIso() } : x,
      ),
      audit: audit({ actor: "Rescue/NGO desk", action: "shelters.update", entity: id, detail: `occupancy: ${s.occupancy} → ${occupancy}` }),
    },
  });
  return null;
}

export function publishAlert(a: {
  title: string;
  severity: Severity;
  areaId: string;
  body: string;
  instructions: string[];
  source: string;
  expiresAt: string | null;
  asDraft: boolean;
}) {
  const at = nowIso();
  const id = nextId(
    "AL",
    state.data.alerts.map((x) => x.id),
  );
  const alert: FloodAlert = {
    id,
    title: a.title,
    severity: a.severity,
    status: a.asDraft ? "draft" : "active",
    areaId: a.areaId,
    source: a.source,
    publishedAt: a.asDraft ? null : at,
    expiresAt: a.expiresAt,
    updatedAt: at,
    body: a.body,
    instructions: a.instructions,
    shelterIds: [],
    verification: a.asDraft ? "unverified" : "verified",
  };
  set({
    data: {
      ...state.data,
      alerts: [alert, ...state.data.alerts],
      audit: audit({
        actor: "Government alert editor",
        action: "alerts.insert",
        entity: id,
        detail: a.asDraft ? "saved draft" : "published (human authorization confirmed)",
      }),
    },
  });
  return id;
}

export function verifyNeed(id: string, decision: "verified" | "rejected") {
  set({
    data: {
      ...state.data,
      needs: state.data.needs.map((n) =>
        n.id === id
          ? {
              ...n,
              verification: decision,
              updatedAt: nowIso(),
              assistance: decision === "verified" && n.assistance === "assessed" ? "verified" : n.assistance,
            }
          : n,
      ),
      audit: audit({ actor: "Government verifier", action: "needs.update", entity: id, detail: `verification → ${decision}` }),
    },
  });
}

const ORDER = ["reported", "assessed", "verified", "assistance_planned", "delivered"] as const;
export function advanceNeed(id: string): string | null {
  const n = state.data.needs.find((x) => x.id === id);
  if (!n) return "Need not found.";
  const next = ORDER[ORDER.indexOf(n.assistance) + 1];
  if (!next) return "Already delivered.";
  if (ORDER.indexOf(next) >= 2 && n.verification !== "verified") return "Assistance status requires a verified need.";
  set({
    data: {
      ...state.data,
      needs: state.data.needs.map((x) => (x.id === id ? { ...x, assistance: next, updatedAt: nowIso() } : x)),
      audit: audit({ actor: "Rescue/NGO desk", action: "needs.update", entity: id, detail: `assistance → ${next}` }),
    },
  });
  return null;
}

export function markNotificationRead(id: string | "all", portal: "citizen" | "government") {
  set({
    data: {
      ...state.data,
      notifications: state.data.notifications.map((n) => (n.portal === portal && (id === "all" || n.id === id) ? { ...n, read: true } : n)),
    },
  });
}
