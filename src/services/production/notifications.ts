import "server-only";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export interface NotificationRow {
  id: string;
  kind: string;
  title: string;
  body: string;
  entityType: string | null;
  entityId: string | null;
  readAt: string | null;
  createdAt: string;
  simulated: boolean;
}
type Raw = {
  id: string;
  kind: string;
  title: string;
  body: string;
  entity_type: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
  simulated: boolean;
};

/** RLS returns only the caller's own notifications. */
export async function listNotifications(limit = 50): Promise<NotificationRow[]> {
  const sb = await createClient();
  const rows = unwrap(
    await sb
      .from("notifications")
      .select("id,kind,title,body,entity_type,entity_id,read_at,created_at,simulated")
      .order("created_at", { ascending: false })
      .limit(limit),
  ) as Raw[];
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    body: r.body,
    entityType: r.entity_type,
    entityId: r.entity_id,
    readAt: r.read_at,
    createdAt: r.created_at,
    simulated: r.simulated,
  }));
}
export async function markAllRead() {
  const sb = await createClient();
  unwrap(await sb.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null));
}
export async function markRead(id: string) {
  const sb = await createClient();
  unwrap(await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id));
}
