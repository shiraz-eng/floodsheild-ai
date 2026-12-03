import { Suspense } from "react";
import { Skeleton } from "@/components/feedback/states";
import { RequestList } from "@/features/live/request-views";
import { isDemoMode } from "@/lib/config/env";
import { listRequests } from "@/services/production/requests";
import DemoRequests from "./demo-page";

async function Real() {
  return (
    <RequestList
      rows={await listRequests()}
      base="/citizen/requests"
      title="My Requests"
      subtitle="Requests appear here only after the server confirmed them."
    />
  );
}
export default function Page() {
  if (isDemoMode()) return <DemoRequests />;
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Real />
    </Suspense>
  );
}
