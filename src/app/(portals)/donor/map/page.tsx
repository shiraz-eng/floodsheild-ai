import { Switch } from "@/features/live/shell";
import { DemoMapPage } from "@/features/maps/demo-map-page";
import { RealMapPage } from "@/features/maps/map-page";

const title = "Impact Map";
const subtitle = "Verified shelters and affected areas only. No private or personal locations are shown.";
export default function Page() {
  return (
    <Switch demo={<DemoMapPage title={title} subtitle={subtitle} label="Donor impact map" verifiedOnly />}>
      <RealMapPage title={title} subtitle={subtitle} label="Donor impact map" />
    </Switch>
  );
}
