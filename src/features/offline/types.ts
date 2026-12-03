// Offline/sync contracts (docs/OFFLINE_ARCHITECTURE.md). Types only. In Phase 5 there is NO IndexedDB, service worker or real
// synchronization: the demo store simulates the lifecycle in memory/localStorage and labels it simulated.

/** The required report lifecycle, plus the failure states. "received" and "verified" may only be shown after server data says so. */
export type SyncState = "saved" | "pending" | "received" | "verified" | "failed" | "rejected" | "conflict";

export const SYNC_ORDER = ["saved", "pending", "received", "verified"] as const;

export interface ConnectivityState {
  online: boolean;
  /** True when connectivity is being simulated (demo toggle) rather than detected. */
  simulated: boolean;
  lastCheckedAt: string | null;
}

export interface OutboxRecord {
  /** Client-generated idempotency key, never regenerated on retry. */
  key: string;
  kind: "help_request" | "damage_report";
  state: SyncState;
  attempts: number;
  savedAt: string;
  serverId?: string;
  error?: string;
}

/** Labels shown to users. Only server-confirmed states may use the words "Received"/"Verified". */
export const SYNC_STATE_LABEL: Record<SyncState, string> = {
  saved: "Saved on device",
  pending: "Pending synchronization",
  received: "Received by server",
  verified: "Verified",
  failed: "Sync failed",
  rejected: "Rejected",
  conflict: "Conflict",
};
