import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export const distributionSchema = z.object({
  needId: z.uuid({ error: "Choose a need." }),
  orgId: z.uuid(),
  pledgeId: z.uuid().optional(),
  quantity: z.coerce.number({ error: "Enter a whole number." }).int("Enter a whole number.").min(1, "Enter at least 1.").max(100000),
  unit: z.string().trim().max(30).optional(),
});
export const distStatusSchema = z.object({ id: z.uuid(), status: z.enum(["in_transit", "delivered"]) });

export interface DistributionRow {
  id: string;
  needId: string;
  label: string;
  status: string;
  deliveredAt: string | null;
  simulated: boolean;
}

/** RLS: government and the owning organization see rows; donors see only distributions linked to their own pledges. */
export async function listDistributions(): Promise<DistributionRow[]> {
  const sb = await createClient();
  const rows = unwrap(
    await sb
      .from("distributions")
      .select("id,need_id,quantity_label,status,delivered_at,simulated")
      .order("created_at", { ascending: false })
      .limit(100),
  ) as { id: string; need_id: string; quantity_label: string; status: string; delivered_at: string | null; simulated: boolean }[];
  return rows.map((r) => ({
    id: r.id,
    needId: r.need_id,
    label: r.quantity_label,
    status: r.status,
    deliveredAt: r.delivered_at,
    simulated: r.simulated,
  }));
}
export async function recordDistribution(raw: unknown) {
  const i = distributionSchema.parse(raw);
  const sb = await createClient();
  unwrap(
    await sb.rpc("record_distribution", {
      p_need: i.needId,
      p_org: i.orgId,
      p_quantity: i.quantity,
      p_unit: i.unit ?? null,
      p_status: "planned",
      p_pledge: i.pledgeId ?? null,
    }),
  );
}
export async function updateDistributionStatus(raw: unknown) {
  const i = distStatusSchema.parse(raw);
  const sb = await createClient();
  unwrap(await sb.rpc("update_distribution_status", { p_id: i.id, p_status: i.status }));
}
