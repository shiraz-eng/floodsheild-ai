import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export const resourceSchema = z.object({
  orgId: z.uuid(),
  kind: z.enum(["vehicle", "supply", "volunteer", "equipment"], { error: "Choose a type." }),
  label: z.string().trim().min(2, "Enter a name.").max(120),
  quantity: z.coerce.number({ error: "Enter a whole number." }).int("Enter a whole number.").min(0).max(100000),
});
export const allocateSchema = z.object({
  resourceId: z.uuid(),
  quantity: z.coerce.number({ error: "Enter a whole number." }).int("Enter a whole number.").min(1, "Enter at least 1.").max(100000),
  note: z.string().trim().max(300).optional(),
});

export interface ResourceRow {
  id: string;
  organizationId: string;
  kind: string;
  label: string;
  quantity: number;
  allocated: number;
  status: string;
  updatedAt: string;
  simulated: boolean;
}
type Raw = {
  id: string;
  organization_id: string;
  kind: string;
  label: string;
  quantity: number;
  allocated: number;
  status: string;
  updated_at: string;
  simulated: boolean;
};

/** RLS: government sees all; a responder sees its own organization's resources. Volunteers are a count/label only (no personal data). */
export async function listResources(): Promise<ResourceRow[]> {
  const sb = await createClient();
  return (
    unwrap(
      await sb.from("resources").select("id,organization_id,kind,label,quantity,allocated,status,updated_at,simulated").order("label"),
    ) as Raw[]
  ).map((r) => ({
    id: r.id,
    organizationId: r.organization_id,
    kind: r.kind,
    label: r.label,
    quantity: r.quantity,
    allocated: r.allocated,
    status: r.status,
    updatedAt: r.updated_at,
    simulated: r.simulated,
  }));
}
export async function createResource(raw: unknown) {
  const i = resourceSchema.parse(raw);
  const sb = await createClient();
  unwrap(await sb.from("resources").insert({ organization_id: i.orgId, kind: i.kind, label: i.label, quantity: i.quantity }));
}
export async function allocateResource(raw: unknown) {
  const i = allocateSchema.parse(raw);
  const sb = await createClient();
  unwrap(
    await sb.rpc("allocate_resource", {
      p_resource: i.resourceId,
      p_quantity: i.quantity,
      p_assignment: null,
      p_need: null,
      p_note: i.note || null,
    }),
  );
}
