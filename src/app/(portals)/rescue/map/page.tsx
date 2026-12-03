import { Switch } from "@/features/live/shell";
import { DemoMapPage } from "@/features/maps/demo-map-page";
import { RealMapPage } from "@/features/maps/map-page";

const title = "Operations Map";
const subtitle = "Shelters and affected areas for response planning. Assignment locations are not mapped yet.";
export default function Page() {
  return (
    <Switch demo={<DemoMapPage title={title} subtitle={subtitle} label="Operations map" />}>
      <RealMapPage title={title} subtitle={subtitle} label="Operations map" />
    </Switch>
  );
}
