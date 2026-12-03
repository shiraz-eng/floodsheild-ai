import { PageHeader } from "@/components/ui/core";
import { ShelterCards } from "@/features/live/shelter-list";
import { ErrorBanner, Switch } from "@/features/live/shell";
import { listShelters } from "@/services/production/shelters";
import { verifyShelterAction } from "../../ops-actions";
import Demo from "./demo-page";

async function Real({ searchParams }: { searchParams: PageProps<"/government/shelters">["searchParams"] }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader title="Shelters" subtitle="Verification is a human decision. Occupancy is updated by the responsible organization." />
      <ErrorBanner error={error} />
      <ShelterCards rows={await listShelters()} back="/government/shelters" verify={verifyShelterAction} />
    </div>
  );
}
export default function Page(props: PageProps<"/government/shelters">) {
  return (
    <Switch demo={<Demo />}>
      <Real searchParams={props.searchParams} />
    </Switch>
  );
}
