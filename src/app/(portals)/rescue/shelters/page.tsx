import { DeferredPortal } from "@/components/shared/deferred-portal";
import { PageHeader } from "@/components/ui/core";
import { ShelterCards } from "@/features/live/shelter-list";
import { ErrorBanner, Switch } from "@/features/live/shell";
import { listShelters } from "@/services/production/shelters";
import { updateOccupancyAction } from "../../ops-actions";

async function Real({ searchParams }: { searchParams: PageProps<"/rescue/shelters">["searchParams"] }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader title="Shelters" subtitle="Keep occupancy current. Out-of-date shelters are not shown as available to the public." />
      <ErrorBanner error={error} />
      <ShelterCards rows={await listShelters()} back="/rescue/shelters" action={updateOccupancyAction} />
    </div>
  );
}
export default function Page(props: PageProps<"/rescue/shelters">) {
  return (
    <Switch demo={<DeferredPortal portal="rescue" />}>
      <Real searchParams={props.searchParams} />
    </Switch>
  );
}
