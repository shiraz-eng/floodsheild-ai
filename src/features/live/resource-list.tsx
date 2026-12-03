import { SimulatedMark } from "@/components/feedback/states";
import { Button, Card, Input } from "@/components/ui/core";
import type { ResourceRow } from "@/services/production/resources";

export function ResourceCards({ rows, back, allocate }: { rows: ResourceRow[]; back: string; allocate: (f: FormData) => Promise<void> }) {
  return (
    <>
      {rows.length === 0 ? <Card className="p-4 text-sm">No resources recorded.</Card> : null}
      {rows.map((r) => (
        <Card key={r.id} className="space-y-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <strong>{r.label}</strong>
            <span className="text-xs text-fs-muted">{r.kind}</span>
            {r.simulated ? <SimulatedMark /> : null}
          </div>
          <p className="text-xs text-fs-muted">
            Total {r.quantity} · Allocated {r.allocated} · Available {r.quantity - r.allocated}
          </p>
          <form action={allocate} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="resourceId" value={r.id} />
            <input type="hidden" name="back" value={back} />
            <label className="text-sm">
              Quantity
              <Input name="quantity" type="number" min={1} defaultValue={1} className="w-24" />
            </label>
            <label className="text-sm">
              Note
              <Input name="note" maxLength={300} className="w-56" />
            </label>
            <Button type="submit" variant="secondary">
              Allocate
            </Button>
          </form>
        </Card>
      ))}
    </>
  );
}
