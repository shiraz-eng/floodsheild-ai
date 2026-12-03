import { Suspense } from "react";
import { GovAssignmentDetail } from "@/features/rescue/gov-assignment-detail";
import { Skeleton } from "@/components/feedback/states";

async function Inner({ params }: { params: PageProps<"/government/rescue/[id]">["params"] }) {
  const { id } = await params;
  return <GovAssignmentDetail id={id} />;
}
export default function Page({ params }: PageProps<"/government/rescue/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner params={params} />
    </Suspense>
  );
}
