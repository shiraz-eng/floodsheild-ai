"use client";
// Domain-level shared pieces used by BOTH portals (single implementation).
import { ArrowRight, Landmark, Megaphone, User } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { scenario } from "@/data/demo/scenario";
import type { AssistanceStatus, FloodAlert, Shelter } from "@/types/domain";
import { cn } from "@/lib/utilities/cn";
import { fmtDateTime, pct, relTime } from "@/lib/utilities/format";
import { SeverityTag, StatusTag, Tag } from "@/components/ui/core";

export const areaName = (id: string) => scenario.areas.find((a) => a.id === id)?.name ?? id;
export const teamName = (id: string) => scenario.teams.find((t) => t.id === id)?.name ?? id;
export const orgName = (id: string) => scenario.orgs.find((o) => o.id === id)?.name ?? id;

/** OFFICIAL content class (TS-1): navy rule + "Official alert" label + source + time + verification. */
export function OfficialAlertCard({ alert, href, compact }: { alert: FloodAlert; href?: string; compact?: boolean }) {
  const body = (
    <article
      className={cn(
        "rounded-fs-lg border border-fs-border border-l-4 bg-fs-surface p-4",
        alert.severity === "critical" ? "border-l-fs-critical" : alert.severity === "warning" ? "border-l-fs-warning" : "border-l-fs-info",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Tag tone="neutral" icon={Landmark}>
          Official alert
        </Tag>
        <SeverityTag level={alert.severity} />
        <StatusTag status={alert.status} />
        {alert.verification === "verified" ? <Tag tone="success">Verified source</Tag> : <Tag tone="neutral">Unverified</Tag>}
      </div>
      <h3 className="mt-2 text-base font-semibold text-fs-text">{alert.title}</h3>
      <p className="text-sm text-fs-muted">{areaName(alert.areaId)}</p>
      {!compact && <p className="mt-2 text-sm text-fs-text">{alert.body}</p>}
      <p className="mt-2 text-xs text-fs-muted">
        {alert.source} ·{" "}
        {alert.publishedAt ? `Published ${fmtDateTime(alert.publishedAt)} (${relTime(alert.publishedAt)})` : "Not published"}
        {alert.expiresAt ? ` · Expires ${fmtDateTime(alert.expiresAt)}` : ""}
      </p>
      {href && (
        <p className="mt-2 flex items-center gap-1 text-sm font-medium text-fs-action">
          View details
          <ArrowRight aria-hidden className="size-4" />
        </p>
      )}
    </article>
  );
  return href ? (
    <Link href={href} className="block rounded-fs-lg hover:shadow-sm">
      {body}
    </Link>
  ) : (
    body
  );
}

/** USER-SUBMITTED content class (TS-1): visibly different from official alerts. */
export function UserReportLabel({ children }: { children?: ReactNode }) {
  return (
    <Tag tone="neutral" icon={User}>
      {children ?? "User-submitted, unverified unless marked"}
    </Tag>
  );
}
export const AdvisoryMark = () => (
  <Tag tone="info" icon={Megaphone}>
    Advisory guidance
  </Tag>
);

const STEPS: { key: AssistanceStatus; label: string }[] = [
  { key: "reported", label: "Reported" },
  { key: "assessed", label: "Assessed" },
  { key: "verified", label: "Verified" },
  { key: "assistance_planned", label: "Assistance planned" },
  { key: "delivered", label: "Delivered" },
];
/** Recovery assistance stepper (FR-10c). Step state is conveyed by text and a check mark, not color alone. */
export function AssistanceProgress({ status }: { status: AssistanceStatus }) {
  const at = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="flex flex-wrap gap-1 text-xs" aria-label="Assistance progress">
      {STEPS.map((s, i) => (
        <li
          key={s.key}
          aria-current={i === at ? "step" : undefined}
          className={cn(
            "rounded-fs-sm border px-2 py-1",
            i < at
              ? "border-green-200 bg-fs-success-bg text-fs-success"
              : i === at
                ? "border-fs-action bg-fs-info-bg font-semibold text-fs-action"
                : "border-fs-border text-fs-muted",
          )}
        >
          {i < at ? "✓ " : ""}
          {s.label}
        </li>
      ))}
    </ol>
  );
}

export function CapacityBar({ shelter }: { shelter: Shelter }) {
  const p = pct(shelter.occupancy, shelter.capacity);
  const tone = p >= 100 ? "bg-fs-critical" : p >= 90 ? "bg-fs-warning" : "bg-fs-success";
  return (
    <div>
      <div className="flex justify-between text-xs text-fs-muted">
        <span>
          {shelter.occupancy} / {shelter.capacity} occupied
        </span>
        <span>{p}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-fs-border" role="img" aria-label={`${p} percent occupied`}>
        <div className={cn("h-full", tone)} style={{ width: `${Math.min(100, p)}%` }} />
      </div>
    </div>
  );
}

const FRESH_MIN = 6 * 60; // proposed freshness window: 6 h (docs/DATABASE_SCHEMA.md, TS-6)
export const isFresh = (iso: string) => (new Date(scenario.now).getTime() - new Date(iso).getTime()) / 60000 <= FRESH_MIN;
export function FreshnessTag({ iso }: { iso: string }) {
  return isFresh(iso) ? (
    <Tag tone="success" icon={false}>
      Updated {relTime(iso)}
    </Tag>
  ) : (
    <Tag tone="warning">Possibly outdated · {relTime(iso)}</Tag>
  );
}
/** Availability is claimed only for verified AND fresh shelters (TS-6). */
export function availability(s: Shelter): { label: string; tone: "success" | "warning" | "critical" | "neutral" } {
  if (s.verification !== "verified") return { label: "Availability not verified", tone: "neutral" };
  if (!isFresh(s.updatedAt)) return { label: "Status unconfirmed (outdated)", tone: "warning" };
  if (s.operational === "full") return { label: "Full", tone: "critical" };
  if (s.operational === "near_full") return { label: "Near full", tone: "warning" };
  if (s.operational === "closed") return { label: "Closed", tone: "neutral" };
  return { label: "Space reported", tone: "success" };
}
export const AvailabilityTag = ({ s }: { s: Shelter }) => {
  const a = availability(s);
  return <Tag tone={a.tone}>{a.label}</Tag>;
};
