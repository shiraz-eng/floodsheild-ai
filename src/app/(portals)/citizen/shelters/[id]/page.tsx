import { Suspense } from "react";
import { CitizenShelterDetail } from "@/features/shelters/citizen-shelter-detail";
import { Skeleton } from "@/components/feedback/states";

async function Inner({ params }: { params: PageProps<"/citizen/shelters/[id]">["params"] }) {
  const { id } = await params;
  return <CitizenShelterDetail id={id} />;
}
export default function Page({ params }: PageProps<"/citizen/shelters/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner params={params} />
    </Suspense>
  );
}
