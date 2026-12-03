import { Switch } from "@/features/live/shell";
import { DemoMapPage } from "@/features/maps/demo-map-page";
import { RealMapPage } from "@/features/maps/map-page";

const title = "Flood Intelligence Map";
const subtitle = "Shelters and affected areas across Pakistan. Decisions on verification and dispatch stay with authorized staff.";
export default function Page() {
  return (
    <Switch demo={<DemoMapPage title={title} subtitle={subtitle} label="Government flood map" />}>
      <RealMapPage title={title} subtitle={subtitle} label="Government flood map" />
    </Switch>
  );
}
