import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export const pledgeSchema = z.object({
  needId: z.uuid(),
  quantity: z.coerce
    .number({ error: "Enter a whole number." })
    .int("Enter a whole number.")
    .min(1, "Enter a quantity of at least 1.")
    .max(100000),
  unit: z.string().trim().max(30).optional(),
});

export interface NeedRow {
  id: string;
  title: string;
  description: string;
  area: string;
  type: string;
  assistanceStatus: string;
  required: number | null;
  unit: string | null;
  pledged: number;
  delivered: number;
  verified: boolean;
  updatedAt: string;
  simulated: boolean;
}
export interface PledgeRow {
  id: string;
  needId: string;
  label: string;
  status: string;
  createdAt: string;
}
type RawNeed = {
  id: string;
  title: string;
  description: string;
  area: string;
  type: string;
  assistance_status: string;
  quantity_required: number | null;
  quantity_unit: string | null;
  quantity_pledged: number;
  quantity_delivered: number;
  verification_status: string;
  updated_at: string;
  simulated: boolean;
};

/** De-identified, verified needs only (RLS). Pledged (committed) and delivered (confirmed by a responder) are kept separate. */
export async function listNeeds(): Promise<NeedRow[]> {
  const sb = await createClient();
  const rows = unwrap(
    await sb
      .from("needs")
      .select(
        "id,title,description,area,type,assistance_status,quantity_required,quantity_unit,quantity_pledged,quantity_delivered,verification_status,updated_at,simulated",
      )
      .order("updated_at", { ascending: false })
      .limit(100),
  ) as RawNeed[];
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    area: r.area,
    type: r.type,
    assistanceStatus: r.assistance_status,
    required: r.quantity_required,
    unit: r.quantity_unit,
    pledged: r.quantity_pledged,
    delivered: r.quantity_delivered,
    verified: r.verification_status === "verified",
    updatedAt: r.updated_at,
    simulated: r.simulated,
  }));
}
export async function listMyPledges(): Promise<PledgeRow[]> {
  const sb = await createClient();
  const rows = unwrap(
    await sb.from("pledges").select("id,need_id,amount_label,status,created_at").order("created_at", { ascending: false }),
  ) as { id: string; need_id: string; amount_label: string; status: string; created_at: string }[];
  return rows.map((r) => ({ id: r.id, needId: r.need_id, label: r.amount_label, status: r.status, createdAt: r.created_at }));
}
export async function createPledge(raw: unknown) {
  const i = pledgeSchema.parse(raw);
  const sb = await createClient();
  return unwrap(await sb.rpc("create_pledge", { p_need: i.needId, p_quantity: i.quantity, p_unit: i.unit || null })) as string;
}
export async function withdrawPledge(id: string) {
  const sb = await createClient();
  unwrap(await sb.rpc("withdraw_pledge", { p_id: z.uuid().parse(id) }));
}
