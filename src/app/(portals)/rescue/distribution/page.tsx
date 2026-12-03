import { DeferredPortal } from "@/components/shared/deferred-portal";
import { SimulatedMark } from "@/components/feedback/states";
import { Button, Card, Input, PageHeader, Select, StatusTag } from "@/components/ui/core";
import { ErrorBanner, Switch } from "@/features/live/shell";
import { getSession } from "@/lib/auth/session";
import { listDistributions } from "@/services/production/distributions";
import { listNeeds } from "@/services/production/pledges";
import { recordDistributionAction, updateDistributionAction } from "../../ops-actions";

async function Real({ searchParams }: { searchParams: PageProps<"/rescue/distribution">["searchParams"] }) {
  const { error } = await searchParams;
  const s = await getSession();
  const org = s.user?.orgs.find((o) => o.status === "active");
  const [needs, dists] = await Promise.all([listNeeds(), listDistributions()]);
  const verified = needs;
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader
        title="Relief distribution"
        subtitle="Record planned deliveries for needs. Only a recorded delivery counts as delivered; pledges alone do not."
      />
      <ErrorBanner error={error} />
      {org ? (
        <Card className="p-4">
          <form action={recordDistributionAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="orgId" value={org.id} />
            <input type="hidden" name="back" value="/rescue/distribution" />
            <label className="text-sm">
              Need
              <Select name="needId" defaultValue="">
                <option value="" disabled>
                  Choose…
                </option>
                {verified.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </Select>
            </label>
            <label className="text-sm">
              Quantity
              <Input name="quantity" type="number" min={1} defaultValue={1} className="w-24" />
            </label>
            <label className="text-sm">
              Unit
              <Input name="unit" maxLength={30} className="w-28" />
            </label>
            <Button type="submit">Record planned delivery</Button>
          </form>
        </Card>
      ) : null}
      {dists.length === 0 ? <Card className="p-4 text-sm">No distributions recorded.</Card> : null}
      {dists.map((d) => (
        <Card key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div className="text-sm">
            <strong>{d.label}</strong> for {needs.find((n) => n.id === d.needId)?.title ?? "a need"}{" "}
            {d.simulated ? <SimulatedMark /> : null}
          </div>
          <div className="flex items-center gap-2">
            <StatusTag status={d.status} />
            {d.status !== "delivered" ? (
              <form action={updateDistributionAction} className="flex gap-2">
                <input type="hidden" name="id" value={d.id} />
                <input type="hidden" name="back" value="/rescue/distribution" />
                {d.status === "planned" ? (
                  <Button type="submit" name="status" value="in_transit" variant="secondary">
                    In transit
                  </Button>
                ) : null}
                <Button type="submit" name="status" value="delivered">
                  Confirm delivered
                </Button>
              </form>
            ) : null}
          </div>
        </Card>
      ))}
    </div>
  );
}
export default function Page(props: PageProps<"/rescue/distribution">) {
  return (
    <Switch demo={<DeferredPortal portal="rescue" />}>
      <Real searchParams={props.searchParams} />
    </Switch>
  );
}
