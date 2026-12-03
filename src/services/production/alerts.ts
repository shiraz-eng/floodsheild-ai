import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export const ALERT_SEVERITIES = ["critical", "warning", "advisory", "info"] as const;

export const alertDraftSchema = z.object({
  title: z.string().trim().min(5, "Enter a title of at least 5 characters.").max(120),
  body: z.string().trim().min(10, "Enter the alert text (at least 10 characters).").max(2000),
  location: z.string().trim().min(2, "Enter the location or zone.").max(200),
  severity: z.enum(ALERT_SEVERITIES, { error: "Choose a severity." }),
  source: z.string().trim().min(2).max(120),
  expiresAt: z.string().trim().optional(),
});
export type AlertDraftInput = z.infer<typeof alertDraftSchema>;

export interface AlertRow {
  id: string;
  title: string;
  body: string;
  location: string;
  source: string;
  severity: (typeof ALERT_SEVERITIES)[number];
  status: "draft" | "published" | "withdrawn" | string;
  verificationStatus: string;
  publishedAt: string | null;
  expiresAt: string | null;
  updatedAt: string;
  simulated: boolean;
}

const COLS = "id,title,body,location,source,severity,status,verification_status,published_at,expires_at,updated_at,simulated";
type Raw = {
  id: string;
  title: string;
  body: string;
  location: string;
  source: string;
  severity: AlertRow["severity"];
  status: string;
  verification_status: string;
  published_at: string | null;
  expires_at: string | null;
  updated_at: string;
  simulated: boolean;
};
const map = (r: Raw): AlertRow => ({
  id: r.id,
  title: r.title,
  body: r.body,
  location: r.location,
  source: r.source,
  severity: r.severity,
  status: r.status,
  verificationStatus: r.verification_status,
  publishedAt: r.published_at,
  expiresAt: r.expires_at,
  updatedAt: r.updated_at,
  simulated: r.simulated,
});

/** RLS decides visibility: citizens/donors/responders see published+verified alerts; government also sees drafts and withdrawn ones. */
export async function listAlerts(): Promise<AlertRow[]> {
  const sb = await createClient();
  const rows = unwrap(await sb.from("alerts").select(COLS).order("updated_at", { ascending: false }).limit(100)) as Raw[];
  return rows.map(map);
}

export async function getAlert(id: string): Promise<AlertRow | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const sb = await createClient();
  const row = unwrap(await sb.from("alerts").select(COLS).eq("id", id).maybeSingle()) as Raw | null;
  return row ? map(row) : null;
}

async function activeIncidentId(): Promise<string> {
  const sb = await createClient();
  const row = unwrap(await sb.from("incidents").select("id").eq("status", "active").maybeSingle()) as { id: string } | null;
  if (!row) throw new (await import("@/lib/errors")).AppError("NOT_FOUND", "There is no active incident.");
  return row.id;
}

export async function createAlertDraft(input: AlertDraftInput, userId: string): Promise<string> {
  const sb = await createClient();
  const incident_id = await activeIncidentId();
  const row = unwrap(
    await sb
      .from("alerts")
      .insert({
        incident_id,
        title: input.title,
        body: input.body,
        location: input.location,
        source: input.source,
        severity: input.severity,
        expires_at: input.expiresAt ? new Date(input.expiresAt).toISOString() : null,
        created_by: userId,
      })
      .select("id")
      .single(),
  ) as { id: string };
  return row.id;
}

export async function publishAlert(id: string) {
  const sb = await createClient();
  unwrap(await sb.rpc("publish_alert", { p_id: id }));
}
export async function withdrawAlert(id: string) {
  const sb = await createClient();
  unwrap(await sb.rpc("withdraw_alert", { p_id: id }));
}

/** Published and not expired: what the public sees as "active". */
export async function listActiveAlerts(): Promise<AlertRow[]> {
  const all = await listAlerts(); // runtime data first: the clock is read only after the request-time fetch
  const now = Date.now();
  return all.filter((a) => a.status === "published" && (!a.expiresAt || new Date(a.expiresAt).getTime() > now));
}
