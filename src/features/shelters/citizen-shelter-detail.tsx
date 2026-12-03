"use client";
import { Phone } from "lucide-react";
import { areaName, availability, AvailabilityTag, CapacityBar, FreshnessTag } from "@/components/shared/domain";
import { MapPanel } from "@/components/maps/map-panel";
import { Banner, EmptyState } from "@/components/feedback/states";
import { Card, CardHeader, LinkButton, PageHeader } from "@/components/ui/core";
import { fmtDateTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

export function CitizenShelterDetail({ id }: { id: string }) {
  const s = useProto((st) => st.data.shelters.find((x) => x.id === id && x.verification === "verified"), [id]);
  if (!s)
    return (
      <EmptyState
        title="Shelter not available"
        body="Only verified shelters are shown to the public."
        action={
          <LinkButton href="/citizen/shelters" variant="secondary">
            Back to shelters
          </LinkButton>
        }
      />
    );
  const a = availability(s);
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={s.name} subtitle={`${areaName(s.areaId)} · ${s.distanceKm} km (simulated)`} actions={<AvailabilityTag s={s} />} />
      {a.tone !== "success" && (
        <div className="mb-4">
          <Banner tone="warning" title={a.label}>
            Do not rely on this shelter without confirming. Contact the shelter or follow official instructions.
          </Banner>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <Card>
            <CardHeader title="Capacity and occupancy" action={<FreshnessTag iso={s.updatedAt} />} />
            <div className="space-y-3 p-4">
              <CapacityBar shelter={s} />
              <p className="text-sm">
                Reported free places: <strong>{Math.max(0, s.capacity - s.occupancy)}</strong> (as of {fmtDateTime(s.updatedAt)}).
              </p>
            </div>
          </Card>
          <Card>
            <CardHeader title="Facilities" />
            <ul className="flex flex-wrap gap-2 p-4">
              {s.facilities.map((f) => (
                <li key={f} className="rounded-fs-sm border border-fs-border bg-fs-bg px-2 py-1 text-sm">
                  {f}
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Accessibility" />
            <ul className="list-disc space-y-1 p-4 pl-8 text-sm">
              {s.accessibility.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Location" />
            <div className="p-3">
              <MapPanel shelters={[s]} selected={s.id} height={220} controls={false} label="Shelter location" />
            </div>
          </Card>
          <Card>
            <CardHeader title="Authorized contact" />
            <div className="space-y-2 p-4 text-sm">
              <p className="flex items-center gap-2">
                <Phone aria-hidden className="size-4" />
                {s.contact}
              </p>
              <p className="text-xs text-fs-muted">Last verified update: {fmtDateTime(s.updatedAt)}. Synthetic contact only.</p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
