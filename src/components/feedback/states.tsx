"use client";
import { AlertOctagon, AlertTriangle, CloudOff, Info, Inbox, RefreshCw, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utilities/cn";
import { Button } from "@/components/ui/core";
import type { SyncState } from "@/types/domain";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-fs-sm bg-fs-border", className)} />;
}

export function EmptyState({
  title,
  body,
  action,
  icon: Icon = Inbox,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <Icon aria-hidden className="size-8 text-fs-muted" />
      <p className="text-sm font-semibold text-fs-text">{title}</p>
      {body && <p className="max-w-sm text-sm text-fs-muted">{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", body, onRetry }: { title?: string; body?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <AlertOctagon aria-hidden className="size-8 text-fs-critical" />
      <p className="text-sm font-semibold text-fs-text">{title}</p>
      {body && <p className="max-w-sm text-sm text-fs-muted">{body}</p>}
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          <RefreshCw aria-hidden className="size-4" />
          Try again
        </Button>
      )}
    </div>
  );
}

const BANNER = {
  critical: { cls: "border-red-200 bg-fs-critical-bg text-fs-critical", icon: AlertOctagon },
  warning: { cls: "border-amber-200 bg-fs-warning-bg text-fs-warning", icon: AlertTriangle },
  info: { cls: "border-sky-200 bg-fs-info-bg text-fs-info", icon: Info },
  offline: { cls: "border-fs-input bg-fs-bg text-fs-text", icon: CloudOff },
};
/** Banner with an icon and a text label so meaning never depends on color alone. */
export function Banner({
  tone,
  title,
  children,
  action,
  live,
}: {
  tone: keyof typeof BANNER;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  live?: boolean;
}) {
  const B = BANNER[tone];
  return (
    <div role={live ? "status" : undefined} className={cn("flex flex-wrap items-start gap-3 rounded-fs-lg border p-3", B.cls)}>
      <B.icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-sm text-fs-text">{children}</div>}
      </div>
      {action}
    </div>
  );
}

/** Report lifecycle label. "Received" and "Verified" are only ever shown after server acknowledgment. */
export const SYNC_LABEL: Record<SyncState, { label: string; hint: string }> = {
  saved: { label: "Saved on device", hint: "Not sent yet. It has not been received by the server." },
  pending: { label: "Pending synchronization", hint: "Sending… it is not received until the server confirms." },
  failed: { label: "Sync failed", hint: "Not received. Retry when you have a connection." },
  conflict: { label: "Conflict", hint: "The server holds a different version. Choose how to proceed." },
  received: { label: "Received by server", hint: "The server acknowledged this report." },
  verified: { label: "Verified", hint: "Authorized personnel verified this report." },
};
const SYNC_CLS: Record<SyncState, string> = {
  saved: "border-fs-input bg-fs-bg text-fs-text",
  pending: "border-amber-200 bg-fs-warning-bg text-fs-warning",
  failed: "border-red-200 bg-fs-critical-bg text-fs-critical",
  conflict: "border-red-200 bg-fs-critical-bg text-fs-critical",
  received: "border-sky-200 bg-fs-info-bg text-fs-info",
  verified: "border-green-200 bg-fs-success-bg text-fs-success",
};
export function SyncBadge({ state }: { state: SyncState }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-fs-sm border px-2 py-0.5 text-xs font-semibold whitespace-nowrap", SYNC_CLS[state])}
    >
      {SYNC_LABEL[state].label}
    </span>
  );
}

export function SimulatedMark({ children = "Simulated data" }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-fs-sm border border-fs-input px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-fs-muted">
      {children}
    </span>
  );
}
