import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export const incidentSchema = z.object({
  id: z.uuid(),
  severity: z.enum(["low", "moderate", "high"], { error: "Choose a severity." }),
  summary: z.string().trim().max(1000),
});
export interface IncidentRow {
  id: string;
  name: string;
  status: string;
  severity: string;
  summary: string | null;
  startedAt: string;
  simulated: boolean;
}

export async function getActiveIncident(): Promise<IncidentRow | null> {
  const sb = await createClient();
  const r = unwrap(
    await sb.from("incidents").select("id,name,status,severity,summary,started_at,simulated").eq("status", "active").maybeSingle(),
  ) as {
    id: string;
    name: string;
    status: string;
    severity: string;
    summary: string | null;
    started_at: string;
    simulated: boolean;
  } | null;
  return r
    ? {
        id: r.id,
        name: r.name,
        status: r.status,
        severity: r.severity,
        summary: r.summary,
        startedAt: r.started_at,
        simulated: r.simulated,
      }
    : null;
}
export async function updateIncident(raw: unknown) {
  const i = incidentSchema.parse(raw);
  const sb = await createClient();
  unwrap(
    await sb
      .from("incidents")
      .update({ severity: i.severity, summary: i.summary || null })
      .eq("id", i.id),
  );
}
