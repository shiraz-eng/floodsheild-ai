import { DeferredPortal } from "@/components/shared/deferred-portal";
import { Button, Card, Input, PageHeader, Select } from "@/components/ui/core";
import { ResourceCards } from "@/features/live/resource-list";
import { ErrorBanner, Switch } from "@/features/live/shell";
import { getSession } from "@/lib/auth/session";
import { listResources } from "@/services/production/resources";
import { allocateResourceAction, createResourceAction } from "../../ops-actions";

async function Real({ searchParams }: { searchParams: PageProps<"/rescue/resources">["searchParams"] }) {
  const { error } = await searchParams;
  const s = await getSession();
  const org = s.user?.orgs.find((o) => o.status === "active");
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader
        title="Resources"
        subtitle="Your organization's vehicles, supplies and volunteer counts. Volunteers are counted only, with no personal details."
      />
      <ErrorBanner error={error} />
      {org ? (
        <Card className="p-4">
          <form action={createResourceAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="orgId" value={org.id} />
            <input type="hidden" name="back" value="/rescue/resources" />
            <label className="text-sm">
              Type
              <Select name="kind" defaultValue="supply">
                <option>vehicle</option>
                <option>supply</option>
                <option>volunteer</option>
                <option>equipment</option>
              </Select>
            </label>
            <label className="text-sm">
              Name
              <Input name="label" maxLength={120} />
            </label>
            <label className="text-sm">
              Total
              <Input name="quantity" type="number" min={0} defaultValue={1} className="w-24" />
            </label>
            <Button type="submit">Add resource</Button>
          </form>
        </Card>
      ) : null}
      <ResourceCards rows={await listResources()} back="/rescue/resources" allocate={allocateResourceAction} />
    </div>
  );
}
export default function Page(props: PageProps<"/rescue/resources">) {
  return (
    <Switch demo={<DeferredPortal portal="rescue" />}>
      <Real searchParams={props.searchParams} />
    </Switch>
  );
}
