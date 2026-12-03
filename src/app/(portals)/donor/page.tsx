import { Suspense } from "react";
import { Banner, SimulatedMark, Skeleton } from "@/components/feedback/states";
import { Button, Card, Input, PageHeader, StatusTag } from "@/components/ui/core";
import { DeferredPortal } from "@/components/shared/deferred-portal";
import { Poller } from "@/features/live/poller";
import { isDemoMode } from "@/lib/config/env";
import { listMyPledges, listNeeds } from "@/services/production/pledges";
import { createPledgeAction, withdrawPledgeAction } from "./actions";

async function Real({ searchParams }: { searchParams: PageProps<"/donor">["searchParams"] }) {
  const { error } = await searchParams;
  const [needs, pledges] = await Promise.all([listNeeds(), listMyPledges()]);
  const title = new Map(needs.map((n) => [n.id, n.title]));
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Poller />
      <PageHeader
        title="Verified needs"
        subtitle="Only verified, de-identified needs appear here. A pledge is a commitment, not a payment, and is not counted as delivered until a responder confirms delivery."
      />
      {typeof error === "string" ? (
        <Banner tone="critical" title="Pledge not recorded">
          {error}
        </Banner>
      ) : null}
      {needs.length === 0 ? <Card className="p-4 text-sm">No verified needs right now.</Card> : null}
      {needs.map((n) => (
        <Card key={n.id} className="space-y-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <strong>{n.title}</strong>
            <StatusTag status={n.assistanceStatus} />
            {n.simulated ? <SimulatedMark /> : null}
          </div>
          <p className="text-sm">{n.description}</p>
          <p className="text-xs text-fs-muted">
            {n.area} · Required: {n.required ?? "not specified"} {n.unit ?? ""} · Pledged (committed): {n.pledged} · Delivered (confirmed):{" "}
            {n.delivered}
          </p>
          <form action={createPledgeAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="needId" value={n.id} />
            <label className="text-sm">
              Quantity
              <Input name="quantity" type="number" min={1} defaultValue={1} className="w-28" />
            </label>
            <label className="text-sm">
              Unit
              <Input name="unit" defaultValue={n.unit ?? ""} maxLength={30} className="w-32" />
            </label>
            <Button type="submit">Pledge</Button>
          </form>
        </Card>
      ))}
      <PageHeader title="My pledges" />
      {pledges.length === 0 ? <Card className="p-4 text-sm">You have no pledges yet.</Card> : null}
      {pledges.map((p) => (
        <Card key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div className="text-sm">
            <strong>{p.label}</strong> for {title.get(p.needId) ?? "a need"}
          </div>
          <div className="flex items-center gap-2">
            <StatusTag status={p.status} />
            {p.status === "pledged" ? (
              <form action={withdrawPledgeAction}>
                <input type="hidden" name="id" value={p.id} />
                <Button type="submit" variant="secondary">
                  Withdraw
                </Button>
              </form>
            ) : null}
          </div>
        </Card>
      ))}
    </div>
  );
}
export default function Page(props: PageProps<"/donor">) {
  if (isDemoMode()) return <DeferredPortal portal="donor" />;
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Real searchParams={props.searchParams} />
    </Suspense>
  );
}
