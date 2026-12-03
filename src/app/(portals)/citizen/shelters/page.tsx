import { PageHeader } from "@/components/ui/core";
import { ShelterCards } from "@/features/live/shelter-list";
import { Switch } from "@/features/live/shell";
import { listShelters } from "@/services/production/shelters";
import Demo from "./demo-page";

async function Real() {
  return (
    <div className="mx-auto max-w-4xl space-y-3">
      <PageHeader
        title="Shelters"
        subtitle="Only verified shelters are listed. Space is shown as available only when the occupancy update is recent; always confirm before travelling."
      />
      <ShelterCards rows={await listShelters()} back="/citizen/shelters" />
    </div>
  );
}
export default function Page() {
  return (
    <Switch demo={<Demo />}>
      <Real />
    </Switch>
  );
}
