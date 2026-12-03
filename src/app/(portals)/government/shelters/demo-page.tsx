"use client";
import { useState } from "react";
import { areaName, CapacityBar, FreshnessTag } from "@/components/shared/domain";
import { Banner } from "@/components/feedback/states";
import { Button, Card, Field, Input, PageHeader, StatusTag, Tag } from "@/components/ui/core";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/overlay";
import type { Shelter } from "@/types/domain";
import { updateShelterOccupancy, useProto } from "@/data/demo/store";

export default function GovShelters() {
  const rows = useProto((s) => s.data.shelters);
  const [sel, setSel] = useState<Shelter | null>(null);
  const [val, setVal] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const totals = rows.reduce((a, s) => ({ cap: a.cap + s.capacity, occ: a.occ + s.occupancy }), { cap: 0, occ: 0 });
  const save = () => {
    const e = updateShelterOccupancy(sel!.id, Number(val));
    if (e) return setErr(e);
    setOk(`${sel!.name}: occupancy updated to ${val}.`);
    setSel(null);
    setErr(null);
  };
  const cols: Column<Shelter>[] = [
    {
      key: "name",
      header: "Shelter",
      sort: (r) => r.name,
      cell: (r) => (
        <>
          <div className="font-semibold">{r.name}</div>
          <div className="text-xs text-fs-muted">
            {r.id} · {areaName(r.areaId)}
          </div>
        </>
      ),
    },
    { key: "cap", header: "Capacity", sort: (r) => r.capacity, cell: (r) => <span className="tabular-nums">{r.capacity}</span> },
    {
      key: "occ",
      header: "Occupancy",
      sort: (r) => r.occupancy / r.capacity,
      className: "min-w-40",
      cell: (r) => <CapacityBar shelter={r} />,
    },
    {
      key: "avail",
      header: "Available",
      sort: (r) => r.capacity - r.occupancy,
      cell: (r) => <span className="font-semibold tabular-nums">{Math.max(0, r.capacity - r.occupancy)}</span>,
    },
    {
      key: "st",
      header: "Status",
      cell: (r) => (
        <div className="flex flex-col items-start gap-1">
          <StatusTag status={r.operational} />
          {r.verification !== "verified" && <Tag tone="neutral">Unverified</Tag>}
        </div>
      ),
    },
    { key: "up", header: "Last updated", hideOnMobile: true, sort: (r) => r.updatedAt, cell: (r) => <FreshnessTag iso={r.updatedAt} /> },
    {
      key: "act",
      header: "",
      cell: (r) => (
        <Button
          variant="secondary"
          className="min-h-9"
          onClick={() => {
            setSel(r);
            setVal(String(r.occupancy));
            setErr(null);
            setOk(null);
          }}
        >
          Update
        </Button>
      ),
    },
  ];
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Shelter Management"
        subtitle={`Total capacity ${totals.cap}, occupied ${totals.occ}, available ${totals.cap - totals.occ} (simulated).`}
      />
      {ok && (
        <div className="mb-4">
          <Banner tone="info" live title="Updated">
            {ok} Recorded in the audit log.
          </Banner>
        </div>
      )}
      <Card>
        <DataTable
          rows={rows}
          columns={cols}
          rowKey={(r) => r.id}
          caption="Shelter inventory"
          searchLabel="Search shelters"
          searchText={(r) => `${r.name} ${areaName(r.areaId)}`}
          filters={[
            {
              key: "st",
              label: "Operational status",
              options: ["open", "near_full", "full", "closed"].map((v) => ({ value: v, label: v.replace("_", " ") })),
              test: (r, v) => r.operational === v,
            },
          ]}
        />
      </Card>
      <Dialog
        open={!!sel}
        onOpenChange={(o) => !o && setSel(null)}
        title="Update shelter occupancy"
        description={sel ? `${sel.name} · capacity ${sel.capacity}` : ""}
      >
        <Field label="Current occupancy" required error={err} hint="Whole number, not above capacity.">
          {(p) => <Input {...p} type="number" inputMode="numeric" value={val} onChange={(e) => setVal(e.target.value)} />}
        </Field>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setSel(null)}>
            Cancel
          </Button>
          <Button onClick={save}>Save update</Button>
        </div>
      </Dialog>
    </div>
  );
}
