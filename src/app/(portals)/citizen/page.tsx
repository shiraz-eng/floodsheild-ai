"use client";
import { ArrowRight, BookOpen, Building2, HandHeart, LifeBuoy, Sparkles, TriangleAlert, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { areaName, OfficialAlertCard } from "@/components/shared/domain";
import { MapPanel } from "@/components/maps/map-panel";
import { Card, CardHeader, LinkButton, PageHeader, SeverityTag, StatusTag, Tag } from "@/components/ui/core";
import { Banner, SimulatedMark, SyncBadge } from "@/components/feedback/states";
import { DEMO_CITIZEN_ID } from "@/data/demo/scenario";
import { relTime } from "@/lib/utilities/format";
import { useProto } from "@/data/demo/store";

const C = "/citizen";
const SHORTCUTS: { href: string; label: string; hint: string; icon: LucideIcon }[] = [
  { href: `${C}/help`, label: "Request Help", hint: "Report an emergency", icon: LifeBuoy },
  { href: `${C}/shelters`, label: "Find Shelter", hint: "Verified shelters", icon: Building2 },
  { href: `${C}/guidance`, label: "Safety Guide", hint: "Before, during, after", icon: BookOpen },
  { href: `${C}/planner`, label: "AI Action Planner", hint: "Advisory guidance", icon: Sparkles },
  { href: `${C}/recovery`, label: "Recovery Assistance", hint: "Track support", icon: HandHeart },
];

export default function CitizenDashboard() {
  const alerts = useProto((s) => s.data.alerts);
  const shelters = useProto((s) => s.data.shelters.filter((x) => x.verification === "verified"));
  const requests = useProto((s) => s.data.requests.filter((r) => r.ownerId === DEMO_CITIZEN_ID));
  const outbox = useProto((s) => s.outbox.filter((o) => o.state !== "received"));
  const top = alerts.find((a) => a.status === "active" && a.severity === "critical");
  const active = requests.filter((r) => r.status !== "resolved" && r.status !== "rejected");

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Your Safety Dashboard"
        subtitle={`${areaName("a-riverside")} · Simulated Riverbend scenario`}
        actions={<SimulatedMark />}
      />

      {top && (
        <Banner
          tone="critical"
          title={`Official warning: ${top.title}`}
          action={
            <LinkButton href={`${C}/alerts/${top.id}`} variant="danger" className="min-h-11">
              View details
            </LinkButton>
          }
        >
          {top.source}, published {relTime(top.publishedAt)}. {top.body}
        </Banner>
      )}

      <section aria-label="Quick actions" className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {SHORTCUTS.map((s, i) => (
          <Link
            key={s.href}
            href={s.href}
            className={`flex min-h-24 flex-col justify-between rounded-fs-lg border p-4 hover:border-fs-action ${i === 0 ? "border-fs-critical bg-fs-critical-bg" : "border-fs-border bg-fs-surface"}`}
          >
            <s.icon aria-hidden className={`size-6 ${i === 0 ? "text-fs-critical" : "text-fs-action"}`} />
            <span>
              <span className="block text-sm font-semibold">{s.label}</span>
              <span className="text-xs text-fs-muted">{s.hint}</span>
            </span>
          </Link>
        ))}
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader
              title="Flood risk near you"
              action={
                <Link href={`${C}/map`} className="text-sm font-medium text-fs-action">
                  Open map
                </Link>
              }
            />
            <div className="p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <SeverityTag level="high" />
                <span className="text-sm">Riverside: water level is rising in nearby areas (simulated).</span>
              </div>
              <MapPanel shelters={shelters} height={260} controls={false} label="Flood-risk map preview" />
            </div>
          </Card>
          <Card>
            <CardHeader
              title="Official alerts"
              action={
                <Link href={`${C}/alerts`} className="text-sm font-medium text-fs-action">
                  All alerts
                </Link>
              }
            />
            <div className="space-y-3 p-4">
              {alerts
                .filter((a) => a.status === "active" || a.status === "advisory")
                .slice(0, 3)
                .map((a) => (
                  <OfficialAlertCard key={a.id} alert={a} href={`${C}/alerts/${a.id}`} compact />
                ))}
            </div>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Active requests"
              action={
                <Link href={`${C}/requests`} className="text-sm font-medium text-fs-action">
                  View all
                </Link>
              }
            />
            <ul className="divide-y divide-fs-border">
              {outbox.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span className="min-w-0 truncate">{o.title}</span>
                  <SyncBadge state={o.state} />
                </li>
              ))}
              {active.map((r) => (
                <li key={r.id}>
                  <Link href={`${C}/requests/${r.id}`} className="flex items-center justify-between gap-2 px-4 py-3 text-sm hover:bg-fs-bg">
                    <span>
                      <span className="font-medium">{r.id}</span> <span className="text-fs-muted">{r.category}</span>
                    </span>
                    <StatusTag status={r.status} />
                  </Link>
                </li>
              ))}
              {active.length + outbox.length === 0 && <li className="px-4 py-6 text-center text-sm text-fs-muted">No active requests.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Safety guidance" />
            <ul className="space-y-2 p-4 text-sm">
              {[
                "Move to higher ground if water is rising.",
                "Do not walk or drive through floodwater.",
                "Keep documents and medicine in a waterproof bag.",
                "Follow official alerts only.",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-fs-warning" />
                  {t}
                </li>
              ))}
            </ul>
            <div className="border-t border-fs-border p-3">
              <Link href={`${C}/guidance`} className="inline-flex items-center gap-1 text-sm font-medium text-fs-action">
                Full safety guide
                <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </Card>
          <Tag tone="neutral" icon={false}>
            Simulated scenario, not live data
          </Tag>
        </div>
      </div>
    </div>
  );
}
