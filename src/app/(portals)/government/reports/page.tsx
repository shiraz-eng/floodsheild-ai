import { Suspense } from "react";
import { Skeleton } from "@/components/feedback/states";
import { RequestList } from "@/features/live/request-views";
import { isDemoMode } from "@/lib/config/env";
import { listRequests } from "@/services/production/requests";
import DemoReports from "./demo-page";

async function Real() {
  return (
    <RequestList
      rows={await listRequests()}
      base="/government/reports"
      title="Help requests"
      subtitle="User-submitted reports awaiting verification. Verification is a human decision."
    />
  );
}
export default function Page() {
  if (isDemoMode()) return <DemoReports />;
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Real />
    </Suspense>
  );
}
