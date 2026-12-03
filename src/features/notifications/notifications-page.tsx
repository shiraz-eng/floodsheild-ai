"use client";
import { AlertTriangle, ClipboardCheck, HandHeart, LifeBuoy, Siren, Activity, Bell, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Card, PageHeader } from "@/components/ui/core";
import { Tabs } from "@/components/ui/overlay";
import { EmptyState } from "@/components/feedback/states";
import type { AppNotification } from "@/types/domain";
import { cn } from "@/lib/utilities/cn";
import { fmtDateTime } from "@/lib/utilities/format";
import { markNotificationRead, useProto } from "@/data/demo/store";

const ICON: Record<AppNotification["kind"], LucideIcon> = {
  alert: AlertTriangle,
  request: LifeBuoy,
  recovery: HandHeart,
  verification: ClipboardCheck,
  assignment: Siren,
  warning: AlertTriangle,
  incident: Activity,
};

export function NotificationsPage({ portal }: { portal: "citizen" | "government" }) {
  const all = useProto((s) => s.data.notifications.filter((n) => n.portal === portal), [portal]);
  const [tab, setTab] = useState("all");
  const list = all.filter((n) => tab === "all" || (tab === "unread" ? !n.read : n.read));
  const unread = all.filter((n) => !n.read).length;
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        subtitle={
          portal === "citizen" ? "Official alerts and updates on your requests." : "Incident updates, verification and assignment notices."
        }
        actions={
          <Button variant="secondary" disabled={unread === 0} onClick={() => markNotificationRead("all", portal)}>
            Mark all as read
          </Button>
        }
      />
      <Card>
        <Tabs
          label="Notification filter"
          value={tab}
          onValueChange={setTab}
          tabs={[
            { value: "all", label: "All", count: all.length },
            { value: "unread", label: "Unread", count: unread },
            { value: "read", label: "Read" },
          ]}
        />
        <p className="sr-only" aria-live="polite">
          {unread} unread notifications
        </p>
        {list.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications here" />
        ) : (
          <ul className="divide-y divide-fs-border">
            {list.map((n) => {
              const I = ICON[n.kind];
              return (
                <li key={n.id} className={cn("flex gap-3 px-4 py-3", !n.read && "bg-fs-info-bg/60")}>
                  <I aria-hidden className="mt-0.5 size-5 shrink-0 text-fs-muted" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {n.title}
                      {!n.read && (
                        <span className="rounded-fs-sm bg-fs-action px-1.5 py-0.5 text-[11px] font-semibold text-white">Unread</span>
                      )}
                    </p>
                    <p className="text-fs-muted">{n.body}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-fs-muted">
                      {fmtDateTime(n.at)}
                      {n.href && (
                        <Link href={n.href} onClick={() => markNotificationRead(n.id, portal)} className="font-medium text-fs-action">
                          Open
                        </Link>
                      )}
                      {!n.read && (
                        <button
                          type="button"
                          className="min-h-8 font-medium text-fs-action"
                          onClick={() => markNotificationRead(n.id, portal)}
                        >
                          Mark as read
                        </button>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <p className="mt-3 text-xs text-fs-muted">
        In-app notifications are simulated. Push, SMS and email delivery are deferred (post-MVP).
      </p>
    </div>
  );
}
