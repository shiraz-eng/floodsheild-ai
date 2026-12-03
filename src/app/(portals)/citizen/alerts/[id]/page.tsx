import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/feedback/states";
import { LiveAlertCard } from "@/features/live/alert-card";
import { CitizenAlertDetail } from "@/features/alerts/citizen-alert-detail";
import { isDemoMode } from "@/lib/config/env";
import { getAlert } from "@/services/production/alerts";

async function Inner({ params }: { params: PageProps<"/citizen/alerts/[id]">["params"] }) {
  const { id } = await params;
  if (isDemoMode()) return <CitizenAlertDetail id={id} />;
  const a = await getAlert(id);
  if (!a || a.status !== "published") notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <LiveAlertCard a={a} />
    </div>
  );
}
export default function Page({ params }: PageProps<"/citizen/alerts/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner params={params} />
    </Suspense>
  );
}
