import { Suspense } from "react";
import { Banner, Skeleton } from "@/components/feedback/states";
import { Card, PageHeader } from "@/components/ui/core";
import { isDemoMode } from "@/lib/config/env";
import { ALERT_SEVERITIES } from "@/services/production/alerts";
import { createAlertAction } from "../../actions";
import { AlertDraftForm } from "./alert-draft-form";
import DemoCreate from "./demo-page";

async function Real({ searchParams }: { searchParams: PageProps<"/government/alerts/new">["searchParams"] }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="New alert draft"
        subtitle="Saved as a draft. Nothing is visible to the public until an authorized person publishes it."
      />
      <Card className="space-y-4 p-4">
        {typeof error === "string" ? (
          <Banner tone="critical" title="Draft not saved">
            {error}
          </Banner>
        ) : null}
        <AlertDraftForm action={createAlertAction} severities={ALERT_SEVERITIES} />
      </Card>
    </div>
  );
}
export default function Page(props: PageProps<"/government/alerts/new">) {
  if (isDemoMode()) return <DemoCreate />;
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Real searchParams={props.searchParams} />
    </Suspense>
  );
}
