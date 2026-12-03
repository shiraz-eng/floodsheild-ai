"use client";
import { Accessibility } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { areaName, AvailabilityTag, CapacityBar, FreshnessTag } from "@/components/shared/domain";
import { MapPanel } from "@/components/maps/map-panel";
import { Banner, EmptyState } from "@/components/feedback/states";
import { Card, Input, PageHeader, Select } from "@/components/ui/core";
import { Tabs, TabPanel } from "@/components/ui/overlay";
import { useProto } from "@/data/demo/store";

export default function ShelterFinder() {
  const all = useProto((s) => s.data.shelters);
  const hidden = all.filter((s) => s.verification !== "verified").length;
  const [view, setView] = useState("list");
  const [q, setQ] = useState("");
  const [acc, setAcc] = useState(false);
  const [sort, setSort] = useState("distance");
  const list = all
    .filter(
      (s) =>
        s.verification === "verified" &&
        `${s.name} ${areaName(s.areaId)}`.toLowerCase().includes(q.toLowerCase()) &&
        (!acc || !s.accessibility.includes("Unknown")),
    )
    .sort((a, b) => (sort === "distance" ? a.distanceKm - b.distanceKm : a.capacity - a.occupancy < b.capacity - b.occupancy ? 1 : -1));

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Shelter Finder"
        subtitle="Nearby verified evacuation centers and their reported capacity. Distances are simulated."
      />
      <div className="mb-4">
        <Banner tone="info" title="Verified shelters only">
          {hidden} unverified shelter{hidden === 1 ? " is" : "s are"} hidden. Capacity is shown as last reported and can change; confirm
          before travelling.
        </Banner>
      </div>
      <Card>
        <Tabs
          label="Shelter views"
          value={view}
          onValueChange={setView}
          tabs={[
            { value: "list", label: "List" },
            { value: "map", label: "Map" },
          ]}
        >
          <div className="flex flex-wrap items-end gap-3 p-3">
            <label className="min-w-48 flex-1">
              <span className="sr-only">Search shelters</span>
              <Input type="search" placeholder="Search by name or area…" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            <label className="text-xs font-medium text-fs-muted">
              <span className="mb-1 block">Sort by</span>
              <Select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="distance">Distance</option>
                <option value="space">Most space</option>
              </Select>
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={acc} onChange={(e) => setAcc(e.target.checked)} className="size-4 accent-[#1764B0]" />
              Accessibility info available
            </label>
          </div>
          <TabPanel value="list" className="p-3 pt-0">
            {list.length === 0 ? (
              <EmptyState title="No verified shelters match" />
            ) : (
              <ul className="space-y-3">
                {list.map((s) => (
                  <li key={s.id} className="rounded-fs-lg border border-fs-border p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link href={`/citizen/shelters/${s.id}`} className="text-base font-semibold text-fs-action hover:underline">
                          {s.name}
                        </Link>
                        <p className="text-sm text-fs-muted">
                          {areaName(s.areaId)} · {s.distanceKm} km (simulated)
                        </p>
                      </div>
                      <AvailabilityTag s={s} />
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <CapacityBar shelter={s} />
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <FreshnessTag iso={s.updatedAt} />
                        <span className="inline-flex items-center gap-1 text-fs-muted">
                          <Accessibility aria-hidden className="size-4" />
                          {s.accessibility.join(", ")}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </TabPanel>
          <TabPanel value="map" className="p-3 pt-0">
            <MapPanel shelters={list} height={420} label="Shelter map" />
          </TabPanel>
        </Tabs>
      </Card>
    </div>
  );
}
