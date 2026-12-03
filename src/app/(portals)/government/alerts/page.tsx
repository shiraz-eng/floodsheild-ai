import { Suspense } from "react";
import { Banner, Skeleton } from "@/components/feedback/states";
import { Button, LinkButton, PageHeader } from "@/components/ui/core";
import { LiveAlertCard } from "@/features/live/alert-card";
import { isDemoMode } from "@/lib/config/env";
import { listAlerts } from "@/services/production/alerts";
import { publishAlertAction, withdrawAlertAction } from "../actions";
import DemoAlerts from "./demo-page";

async function Real({ searchParams }: { searchParams: PageProps<"/government/alerts">["searchParams"] }) {
  const { error } = await searchParams;
  const alerts = await listAlerts();
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader
        title="Alerts"
        subtitle="Drafts are visible to government only. Publishing is a human decision and notifies all approved accounts."
        actions={<LinkButton href="/government/alerts/new">New alert draft</LinkButton>}
      />
      {typeof error === "string" ? (
        <Banner tone="critical" title="Action not completed">
          {error}
        </Banner>
      ) : null}
      {alerts.map((a) => (
        <div key={a.id} className="space-y-2">
          <LiveAlertCard a={a} />
          {a.status === "draft" ? (
            <form action={publishAlertAction} className="flex flex-wrap items-center gap-3 px-1">
              <input type="hidden" name="id" value={a.id} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="authorize" value="yes" required /> I am authorized to publish this official alert.
              </label>
              <Button type="submit">Publish</Button>
            </form>
          ) : null}
          {a.status === "published" ? (
            <form action={withdrawAlertAction} className="px-1">
              <input type="hidden" name="id" value={a.id} />
              <Button type="submit" variant="secondary">
                Withdraw
              </Button>
            </form>
          ) : null}
        </div>
      ))}
    </div>
  );
}
export default function Page(props: PageProps<"/government/alerts">) {
  if (isDemoMode()) return <DemoAlerts />;
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Real searchParams={props.searchParams} />
    </Suspense>
  );
}
