import { PageHeader } from "@/components/ui/core";
import { ResourceCards } from "@/features/live/resource-list";
import { ErrorBanner, Switch } from "@/features/live/shell";
import { listResources } from "@/services/production/resources";
import { allocateResourceAction } from "../../ops-actions";
import Demo from "./demo-page";

async function Real({ searchParams }: { searchParams: PageProps<"/government/resources">["searchParams"] }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader title="Resources" subtitle="Allocation is checked against availability in the database; it cannot exceed the total." />
      <ErrorBanner error={error} />
      <ResourceCards rows={await listResources()} back="/government/resources" allocate={allocateResourceAction} />
    </div>
  );
}
export default function Page(props: PageProps<"/government/resources">) {
  return (
    <Switch demo={<Demo />}>
      <Real searchParams={props.searchParams} />
    </Switch>
  );
}
