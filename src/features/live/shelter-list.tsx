import { SimulatedMark } from "@/components/feedback/states";
import { Button, Card, Input, StatusTag, Tag } from "@/components/ui/core";
import { fmtDateTime } from "@/lib/utilities/format";
import type { ShelterRow } from "@/services/production/shelters";

/** Availability is stated only when verified AND fresh (TS-6); otherwise the card says why it is not shown as available. */
export function ShelterCards({
  rows,
  back,
  action,
  verify,
}: {
  rows: ShelterRow[];
  back: string;
  action?: (f: FormData) => Promise<void>;
  verify?: (f: FormData) => Promise<void>;
}) {
  return (
    <>
      {rows.length === 0 ? <Card className="p-4 text-sm">No shelters to show.</Card> : null}
      {rows.map((s) => (
        <Card key={s.id} className="space-y-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <strong>{s.name}</strong>
            <StatusTag status={s.verified ? "verified" : "unverified"} />
            {s.available ? (
              <Tag tone="success">Space available</Tag>
            ) : (
              <Tag tone="neutral">{!s.verified ? "Not verified" : !s.fresh ? "Update is out of date" : "Full"}</Tag>
            )}
            {s.simulated ? <SimulatedMark /> : null}
          </div>
          <p className="text-sm">{s.location}</p>
          <p className="text-xs text-fs-muted">
            Occupancy {s.occupancy} / capacity {s.capacity} · Last updated {fmtDateTime(s.updatedAt)}
          </p>
          {action ? (
            <form action={action} className="flex items-end gap-2">
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="back" value={back} />
              <label className="text-sm">
                Occupancy
                <Input name="occupancy" type="number" min={0} defaultValue={s.occupancy} className="w-28" />
              </label>
              <Button type="submit" variant="secondary">
                Update
              </Button>
            </form>
          ) : null}
          {verify && !s.verified ? (
            <form action={verify}>
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="back" value={back} />
              <Button type="submit">Verify shelter</Button>
            </form>
          ) : null}
        </Card>
      ))}
    </>
  );
}
