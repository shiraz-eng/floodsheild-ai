import { Card, PageHeader } from "@/components/ui/core";
import { Banner } from "@/components/feedback/states";
import { affectedAreaOverlays, shelterMarkers } from "@/services/production/map-data";
import { LiveMap } from "./live-map";

/** Server component: reads through the caller's RLS client, so each role receives only what it may see (citizens/donors: verified
 *  shelters only). Failure degrades to an honest message with no partial/invented data. */
export async function RealMapPage({ title, subtitle, label }: { title: string; subtitle: string; label: string }) {
  let data: Awaited<ReturnType<typeof load>> | null = null;
  try {
    data = await load();
  } catch {
    data = null;
  }
  return (
    <div className="mx-auto max-w-7xl space-y-3">
      <PageHeader title={title} subtitle={subtitle} />
      {data === null ? (
        <Banner tone="warning" title="Map data is unavailable">
          The records could not be loaded. Nothing is shown rather than out-of-date information. Try again shortly.
        </Banner>
      ) : (
        <Card className="p-3">
          <LiveMap
            label={label}
            markers={data.markers}
            overlays={data.overlays}
            freshness={`Loaded ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`}
            sourceNote="There is no live flood-extent feed connected. Areas shown are only those recorded in this system."
          />
        </Card>
      )}
    </div>
  );
}
async function load() {
  const [markers, overlays] = await Promise.all([shelterMarkers(), affectedAreaOverlays()]);
  return { markers, overlays };
}
