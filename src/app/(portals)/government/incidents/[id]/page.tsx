import { Suspense } from "react";
import { GovIncidentDetail } from "@/features/incidents/gov-incident-detail";
import { Skeleton } from "@/components/feedback/states";

async function Inner({ params }: { params: PageProps<"/government/incidents/[id]">["params"] }) {
  const { id } = await params;
  return <GovIncidentDetail id={id} />;
}
export default function Page({ params }: PageProps<"/government/incidents/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner params={params} />
    </Suspense>
  );
}
