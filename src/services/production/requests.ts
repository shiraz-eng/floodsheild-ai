import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { helpRequestSchema } from "@/lib/validation/reports";
import { unwrap } from "./errors";

export interface AreaRow {
  id: string;
  name: string;
}
export interface RequestRow {
  id: string;
  category: string;
  description: string;
  locationText: string;
  peopleCount: number;
  status: string;
  verificationStatus: string;
  decisionNote: string | null;
  createdAt: string;
  areaId: string | null;
  simulated: boolean;
}
export interface TimelineRow {
  toStatus: string;
  note: string | null;
  actorRole: string | null;
  createdAt: string;
}

const COLS = "id,category,description,location_text,people_count,status,verification_status,decision_note,created_at,area_id,simulated";
type Raw = {
  id: string;
  category: string;
  description: string;
  location_text: string;
  people_count: number;
  status: string;
  verification_status: string;
  decision_note: string | null;
  created_at: string;
  area_id: string | null;
  simulated: boolean;
};
const map = (r: Raw): RequestRow => ({
  id: r.id,
  category: r.category,
  description: r.description,
  locationText: r.location_text,
  peopleCount: r.people_count,
  status: r.status,
  verificationStatus: r.verification_status,
  decisionNote: r.decision_note,
  createdAt: r.created_at,
  areaId: r.area_id,
  simulated: r.simulated,
});

export async function listAreas(): Promise<AreaRow[]> {
  const sb = await createClient();
  return unwrap(await sb.from("affected_areas").select("id,name").order("name")) as AreaRow[];
}

/** Idempotent: the client-generated key is unique per request; a repeat submission returns the existing record. */
export async function submitHelpRequest(raw: unknown, userId: string, idempotencyKey: string): Promise<{ id: string; duplicate: boolean }> {
  const input = helpRequestSchema.parse(raw);
  if (!z.uuid().safeParse(idempotencyKey).success) throw new AppError("VALIDATION", "Invalid submission key.");
  if (!z.uuid().safeParse(input.areaId).success) throw new AppError("VALIDATION", "Choose your area.");
  const sb = await createClient();
  const existing = unwrap(
    await sb.from("help_requests").select("id").eq("requester_id", userId).eq("idempotency_key", idempotencyKey).maybeSingle(),
  ) as { id: string } | null;
  if (existing) return { id: existing.id, duplicate: true };
  const inc = unwrap(await sb.from("incidents").select("id").eq("status", "active").maybeSingle()) as { id: string } | null;
  if (!inc) throw new AppError("NOT_FOUND", "There is no active incident to report against.");
  const row = unwrap(
    await sb
      .from("help_requests")
      .insert({
        incident_id: inc.id,
        requester_id: userId,
        idempotency_key: idempotencyKey,
        description: input.description,
        category: input.category,
        people_count: input.people,
        location_text: input.location,
        area_id: input.areaId,
      })
      .select("id")
      .single(),
  ) as { id: string };
  return { id: row.id, duplicate: false };
}

/** RLS: citizens get only their own rows; government gets all. */
export async function listRequests(): Promise<RequestRow[]> {
  const sb = await createClient();
  return (unwrap(await sb.from("help_requests").select(COLS).order("created_at", { ascending: false }).limit(100)) as Raw[]).map(map);
}

export async function getRequest(id: string): Promise<{ request: RequestRow; timeline: TimelineRow[] } | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const sb = await createClient();
  const row = unwrap(await sb.from("help_requests").select(COLS).eq("id", id).maybeSingle()) as Raw | null;
  if (!row) return null;
  const ev = unwrap(
    await sb
      .from("status_events")
      .select("to_status,note,actor_role,created_at")
      .eq("entity_type", "help_request")
      .eq("entity_id", id)
      .order("created_at"),
  ) as { to_status: string; note: string | null; actor_role: string | null; created_at: string }[];
  return {
    request: map(row),
    timeline: ev.map((e) => ({ toStatus: e.to_status, note: e.note, actorRole: e.actor_role, createdAt: e.created_at })),
  };
}

export const reviewSchema = z.object({
  decision: z.enum(["review", "verify", "reject", "clarify"]),
  note: z.string().trim().max(500).optional(),
});

export async function reviewRequest(id: string, raw: unknown) {
  const input = reviewSchema.parse(raw);
  const sb = await createClient();
  unwrap(await sb.rpc("review_help_request", { p_id: id, p_decision: input.decision, p_note: input.note || null }));
}
