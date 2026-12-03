import { revalidatePath } from "next/cache";
import { SimulatedMark } from "@/components/feedback/states";
import { Button, Card, PageHeader } from "@/components/ui/core";
import { fmtDateTime } from "@/lib/utilities/format";
import { requireActionSession } from "@/lib/auth/authorize";
import { listNotifications, markAllRead } from "@/services/production/notifications";
import { Poller } from "./poller";

async function markAllAction() {
  "use server";
  await requireActionSession("notification:read");
  await markAllRead();
  revalidatePath("/", "layout");
}

/** In-app notifications written by the database. Refreshes about every 15 s while the tab is visible; this is polling, not a live push. */
export async function LiveNotifications() {
  const rows = await listNotifications();
  const unread = rows.filter((r) => !r.readAt).length;
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Poller />
      <PageHeader
        title="Notifications"
        subtitle={`${unread} unread. Updates arrive by periodic refresh (about every 15 seconds), not instantly.`}
        actions={
          <form action={markAllAction}>
            <Button type="submit" variant="secondary">
              Mark all read
            </Button>
          </form>
        }
      />
      {rows.length === 0 ? <Card className="p-4 text-sm">No notifications yet.</Card> : null}
      {rows.map((n) => (
        <Card key={n.id} className="space-y-1 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-sm">{n.title}</strong>
            {!n.readAt ? <span className="rounded bg-fs-info-bg px-1.5 text-xs text-fs-info">Unread</span> : null}
            {n.simulated ? <SimulatedMark /> : null}
          </div>
          <p className="text-sm">{n.body}</p>
          <p className="text-xs text-fs-muted">
            {n.kind} · {fmtDateTime(n.createdAt)}
          </p>
        </Card>
      ))}
    </div>
  );
}
