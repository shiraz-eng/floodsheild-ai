import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/feedback/states";
import { Card, PageHeader, StatusTag } from "@/components/ui/core";
import { DeferredPortal } from "@/components/shared/deferred-portal";
import { Poller } from "@/features/live/poller";
import { isDemoMode } from "@/lib/config/env";
import { fmtDateTime } from "@/lib/utilities/format";
import { listAssignments } from "@/services/production/assignments";

async function Real() {
  const rows = await listAssignments();
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <Poller />
      <PageHeader
        title="Assignments"
        subtitle="Requests assigned to your organization by a human coordinator. Contact details are shared only after you accept."
      />
      {rows.length === 0 ? <Card className="p-4 text-sm">No assignments yet.</Card> : null}
      {rows.map((a) => (
        <Card key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div>
            <Link href={`/rescue/assignments/${a.id}`} className="font-semibold text-fs-action hover:underline">
              {a.requestSummary ?? "Assignment"}
            </Link>
            <div className="text-xs text-fs-muted">
              Priority {a.priority} · {fmtDateTime(a.createdAt)}
            </div>
          </div>
          <StatusTag status={a.status} />
        </Card>
      ))}
    </div>
  );
}
export default function RescuePage() {
  if (isDemoMode()) return <DeferredPortal portal="rescue" />;
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Real />
    </Suspense>
  );
}
