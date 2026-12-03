import { Suspense } from "react";
import { EmptyState, Skeleton } from "@/components/feedback/states";
import { PageHeader } from "@/components/ui/core";
import { isDemoMode } from "@/lib/config/env";
import { LiveAlertCard } from "@/features/live/alert-card";
import { listActiveAlerts } from "@/services/production/alerts";
import DemoAlerts from "./demo-page";

async function Real() {
  const alerts = await listActiveAlerts();
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader
        title="Flood Alerts"
        subtitle="Official warnings only: government-published and verified. Expired or withdrawn alerts are not shown."
      />
      {alerts.length === 0 ? (
        <EmptyState
          title="No active alerts"
          body="There are no active official alerts right now. This does not mean there is no flood risk."
        />
      ) : (
        alerts.map((a) => <LiveAlertCard key={a.id} a={a} href={`/citizen/alerts/${a.id}`} />)
      )}
    </div>
  );
}
export default function Page() {
  if (isDemoMode()) return <DemoAlerts />;
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Real />
    </Suspense>
  );
}
