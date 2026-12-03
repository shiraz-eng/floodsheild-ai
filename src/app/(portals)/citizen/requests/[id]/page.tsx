import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/feedback/states";
import { CitizenRequestDetail } from "@/features/reports/citizen-request-detail";
import { RequestDetail } from "@/features/live/request-views";
import { isDemoMode } from "@/lib/config/env";
import { getRequest } from "@/services/production/requests";

async function Inner({ params }: { params: PageProps<"/citizen/requests/[id]">["params"] }) {
  const { id } = await params;
  if (isDemoMode()) return <CitizenRequestDetail id={id} />;
  const r = await getRequest(id);
  if (!r) notFound();
  return <RequestDetail {...r} />;
}
export default function Page({ params }: PageProps<"/citizen/requests/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner params={params} />
    </Suspense>
  );
}
