// Read-side service contracts. Pages in Phase 5 still read the client-side demo store directly; these contracts are the
// boundary that Phase 6+ pages and API handlers call, so swapping demo -> production is a change of adapter, not of UI.
// Production implementations must run server-side under the caller's session so RLS applies.
import type { FloodAlert, HelpRequest, Need, Shelter } from "@/types/domain";

export type Audience = "public" | "staff";

export interface AlertsService {
  /** Published alerts only; drafts are staff-only. */
  listPublished(): Promise<FloodAlert[]>;
  get(id: string): Promise<FloodAlert | null>;
}

export interface SheltersService {
  /** Public audience sees verified shelters only (TS-6); staff see all. */
  list(audience: Audience): Promise<Shelter[]>;
}

export interface RequestsService {
  /** Citizens see their own requests; staff see all. Contact details are never part of this shape. */
  listOwn(ownerId: string): Promise<HelpRequest[]>;
  listAll(): Promise<HelpRequest[]>;
}

export interface NeedsService {
  /** De-identified needs; donors see verified only. */
  list(opts: { verifiedOnly: boolean }): Promise<Need[]>;
}

export interface ReadServices {
  mode: "demo" | "production";
  alerts: AlertsService;
  shelters: SheltersService;
  requests: RequestsService;
  needs: NeedsService;
}
