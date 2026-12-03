import { Switch } from "@/features/live/shell";
import { RealMapPage } from "@/features/maps/map-page";
import Demo from "./demo-page";

export default function Page() {
  return (
    <Switch demo={<Demo />}>
      <RealMapPage
        title="Flood Map"
        subtitle="Affected areas and verified shelters. Confirm shelter space before travelling."
        label="Citizen flood map"
      />
    </Switch>
  );
}
