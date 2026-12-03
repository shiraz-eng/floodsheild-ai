import Link from "next/link";
import { SimulatedMark } from "@/components/feedback/states";
import { Card, SeverityTag, StatusTag } from "@/components/ui/core";
import { fmtDateTime } from "@/lib/utilities/format";
import type { AlertRow } from "@/services/production/alerts";

/** Official alert (real mode). Source, time and verification are always shown; simulated records are labeled. */
export function LiveAlertCard({ a, href }: { a: AlertRow; href?: string }) {
  return (
    <Card className="space-y-2 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-fs-muted">Official alert</span>
        <SeverityTag level={a.severity} />
        <StatusTag status={a.status} />
        {a.verificationStatus === "verified" ? <StatusTag status="verified" /> : null}
        {a.simulated ? <SimulatedMark /> : null}
      </div>
      <h3 className="text-base font-semibold">
        {href ? (
          <Link href={href} className="hover:underline">
            {a.title}
          </Link>
        ) : (
          a.title
        )}
      </h3>
      <p className="whitespace-pre-line text-sm">{a.body}</p>
      <p className="text-xs text-fs-muted">
        {a.location} · Source: {a.source} ·{" "}
        {a.publishedAt ? `Published ${fmtDateTime(a.publishedAt)}` : `Updated ${fmtDateTime(a.updatedAt)}`}
        {a.expiresAt ? ` · Expires ${fmtDateTime(a.expiresAt)}` : ""}
      </p>
    </Card>
  );
}
