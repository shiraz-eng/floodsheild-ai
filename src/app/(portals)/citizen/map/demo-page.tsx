"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AvailabilityTag, FreshnessTag, areaName } from "@/components/shared/domain";
import { MapPanel } from "@/components/maps/map-panel";
import { Card, CardHeader, Input, PageHeader } from "@/components/ui/core";
import { useProto } from "@/data/demo/store";

export default function CitizenMap() {
  const shelters = useProto((s) => s.data.shelters.filter((x) => x.verification === "verified"));
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const list = shelters.filter((s) => `${s.name} ${areaName(s.areaId)}`.toLowerCase().includes(q.toLowerCase()));
  const shown = sel ? list.filter((s) => s.id === sel) : list;
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Flood Map" subtitle="Affected areas, flood-risk level and verified shelters. All geometry is simulated." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-3 lg:col-span-2">
          <MapPanel shelters={list} selected={sel} onSelect={setSel} height={520} />
        </Card>
        <Card className="self-start">
          <CardHeader title="Find on map" subtitle="Only verified shelters are shown to the public." />
          <div className="p-3">
            <label className="relative block">
              <span className="sr-only">Search shelters or areas</span>
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fs-muted" />
              <Input
                type="search"
                className="pl-9"
                placeholder="Search shelter or area…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
          </div>
          <ul className="divide-y divide-fs-border">
            {shown.map((s) => (
              <li key={s.id} className={s.id === sel ? "bg-fs-info-bg" : ""}>
                <div className="flex items-start justify-between gap-2 px-4 py-3 text-sm">
                  <div>
                    <Link href={`/citizen/shelters/${s.id}`} className="font-medium text-fs-action hover:underline">
                      {s.name}
                    </Link>
                    <div className="text-xs text-fs-muted">{areaName(s.areaId)}</div>
                    <div className="mt-1">
                      <FreshnessTag iso={s.updatedAt} />
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <AvailabilityTag s={s} />
                    <button
                      type="button"
                      className="min-h-9 text-xs font-medium text-fs-action"
                      onClick={() => setSel(sel === s.id ? null : s.id)}
                    >
                      {sel === s.id ? "Show all" : "Highlight"}
                    </button>
                  </div>
                </div>
              </li>
            ))}
            {shown.length === 0 && <li className="px-4 py-6 text-center text-sm text-fs-muted">No shelters match.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
