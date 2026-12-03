"use client";
import { MapPanel } from "@/components/maps/map-panel";
import { Card, PageHeader } from "@/components/ui/core";
import { useProto } from "@/data/demo/store";

export function DemoMapPage({
  title,
  subtitle,
  label,
  verifiedOnly,
}: {
  title: string;
  subtitle: string;
  label: string;
  verifiedOnly?: boolean;
}) {
  const shelters = useProto((s) => (verifiedOnly ? s.data.shelters.filter((x) => x.verification === "verified") : s.data.shelters));
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title={title} subtitle={subtitle} />
      <Card className="p-3">
        <MapPanel shelters={shelters} height={560} label={label} />
      </Card>
    </div>
  );
}
