import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export const PRIORITIES = ["high", "medium", "low"] as const;
export const ASSIGNMENT_STATUSES = ["accepted", "declined", "en_route", "completed"] as const;

export const createAssignmentSchema = z.object({
  requestId: z.uuid(),
  orgId: z.uuid({ error: "Choose an organization." }),
  priority: z.enum(PRIORITIES),
  instructions: z.string().trim().min(10, "Enter instructions (at least 10 characters).").max(1000),
});
export const updateAssignmentSchema = z.object({
  id: z.uuid(),
  status: z.enum(ASSIGNMENT_STATUSES),
  note: z.string().trim().max(500).optional(),
});
export const fieldReportSchema = z.object({
  assignmentId: z.uuid(),
  observation: z.string().trim().min(3, "Enter an observation (at least 3 characters).").max(1000),
});

export interface OrgOption {
  id: string;
  name: string;
}
export interface AssignmentRow {
  id: string;
  helpRequestId: string;
  organizationId: string;
  status: string;
  priority: string;
  instructions: string;
  requestSummary: string | null;
  createdAt: string;
  simulated: boolean;
}
export interface FieldReportRow {
  id: string;
  observation: string;
  createdAt: string;
}

type Raw = {
  id: string;
  help_request_id: string;
  organization_id: string;
  status: string;
  priority: string;
  instructions: string;
  request_summary: string | null;
  created_at: string;
  simulated: boolean;
};
const COLS = "id,help_request_id,organization_id,status,priority,instructions,request_summary,created_at,simulated";
const map = (r: Raw): AssignmentRow => ({
  id: r.id,
  helpRequestId: r.help_request_id,
  organizationId: r.organization_id,
  status: r.status,
  priority: r.priority,
  instructions: r.instructions,
  requestSummary: r.request_summary,
  createdAt: r.created_at,
  simulated: r.simulated,
});

export async function listResponderOrgs(): Promise<OrgOption[]> {
  const sb = await createClient();
  return unwrap(await sb.from("organizations").select("id,name").in("kind", ["rescue_team", "ngo"]).order("name")) as OrgOption[];
}

/** RLS: government sees all; a responder sees only its own organization's assignments. */
export async function listAssignments(requestId?: string): Promise<AssignmentRow[]> {
  const sb = await createClient();
  let q = sb.from("rescue_assignments").select(COLS).order("created_at", { ascending: false }).limit(100);
  if (requestId) q = q.eq("help_request_id", requestId);
  return (unwrap(await q) as Raw[]).map(map);
}

export async function getAssignment(id: string): Promise<{ assignment: AssignmentRow; reports: FieldReportRow[] } | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const sb = await createClient();
  const row = unwrap(await sb.from("rescue_assignments").select(COLS).eq("id", id).maybeSingle()) as Raw | null;
  if (!row) return null;
  const reports = unwrap(
    await sb.from("field_reports").select("id,observation,created_at").eq("assignment_id", id).order("created_at"),
  ) as { id: string; observation: string; created_at: string }[];
  return { assignment: map(row), reports: reports.map((r) => ({ id: r.id, observation: r.observation, createdAt: r.created_at })) };
}

/** Only a human coordinator calls this (server action checks permission; the database re-checks role and request state). */
export async function createAssignment(raw: unknown) {
  const i = createAssignmentSchema.parse(raw);
  const sb = await createClient();
  return unwrap(
    await sb.rpc("create_assignment", {
      p_request: i.requestId,
      p_org: i.orgId,
      p_priority: i.priority,
      p_instructions: i.instructions,
      p_resources: [],
    }),
  ) as string;
}

export async function updateAssignmentStatus(raw: unknown) {
  const i = updateAssignmentSchema.parse(raw);
  const sb = await createClient();
  unwrap(await sb.rpc("update_assignment_status", { p_id: i.id, p_status: i.status, p_note: i.note || null }));
}

export async function addFieldReport(raw: unknown, orgId: string) {
  const i = fieldReportSchema.parse(raw);
  const sb = await createClient();
  const a = unwrap(await sb.from("rescue_assignments").select("organization_id").eq("id", i.assignmentId).maybeSingle()) as {
    organization_id: string;
  } | null;
  if (!a || a.organization_id !== orgId) throw new AppError("FORBIDDEN", "You do not have access to that assignment.");
  unwrap(await sb.from("field_reports").insert({ assignment_id: i.assignmentId, organization_id: orgId, observation: i.observation }));
}
