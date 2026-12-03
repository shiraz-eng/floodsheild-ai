"use client";
import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { areaName, AvailabilityTag, OfficialAlertCard } from "@/components/shared/domain";
import { MapPanel } from "@/components/maps/map-panel";
import { Card, CardHeader, LinkButton, PageHeader } from "@/components/ui/core";
import { EmptyState } from "@/components/feedback/states";
import { useProto } from "@/data/demo/store";

export function CitizenAlertDetail({ id }: { id: string }) {
  const alert = useProto((s) => s.data.alerts.find((a) => a.id === id && a.status !== "draft"), [id]);
  const shelters = useProto((s) => s.data.shelters);
  if (!alert)
    return (
      <EmptyState
        title="Alert not found"
        body="It may have been withdrawn or is not published."
        action={
          <LinkButton href="/citizen/alerts" variant="secondary">
            Back to alerts
          </LinkButton>
        }
      />
    );
  const related = shelters.filter((s) => alert.shelterIds.includes(s.id) && s.verification === "verified");
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={alert.title} subtitle={`${areaName(alert.areaId)} · Alert ${alert.id}`} />
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <OfficialAlertCard alert={alert} />
          <Card>
            <CardHeader
              title="Official safety instructions"
              action={
                <span className="flex items-center gap-1 text-xs text-fs-muted">
                  <ShieldCheck aria-hidden className="size-4" />
                  From {alert.source}
                </span>
              }
            />
            <ol className="list-decimal space-y-2 p-4 pl-9 text-sm">
              {alert.instructions.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ol>
          </Card>
          <Card>
            <CardHeader title="Issuance details" />
            <dl className="grid grid-cols-2 gap-3 p-4 text-sm">
              <div>
                <dt className="text-xs text-fs-muted">Issuing authority</dt>
                <dd className="font-medium">{alert.source}</dd>
              </div>
              <div>
                <dt className="text-xs text-fs-muted">Verification</dt>
                <dd className="font-medium capitalize">{alert.verification}</dd>
              </div>
            </dl>
            <p className="border-t border-fs-border px-4 py-2 text-xs text-fs-muted">
              Expiry time is a prototype field; it is not in the current data model yet.
            </p>
          </Card>
        </div>
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Affected area" />
            <div className="p-3">
              <MapPanel shelters={related} height={240} controls={false} label="Affected-area map" />
            </div>
          </Card>
          <Card>
            <CardHeader title="Related shelters" />
            {related.length === 0 ? (
              <p className="p-4 text-sm text-fs-muted">No verified shelters are linked to this alert.</p>
            ) : (
              <ul className="divide-y divide-fs-border">
                {related.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/citizen/shelters/${s.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-3 text-sm hover:bg-fs-bg"
                    >
                      <span>
                        <span className="block font-medium">{s.name}</span>
                        <span className="text-xs text-fs-muted">{s.distanceKm} km (simulated)</span>
                      </span>
                      <AvailabilityTag s={s} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
