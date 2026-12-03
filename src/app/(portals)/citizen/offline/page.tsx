"use client";
import { CloudOff, RefreshCw } from "lucide-react";
import { Banner, EmptyState, SYNC_LABEL, SyncBadge } from "@/components/feedback/states";
import { Button, Card, CardHeader, PageHeader, Select } from "@/components/ui/core";
import { fmtDateTime } from "@/lib/utilities/format";
import {
  discardItem,
  resolveConflict,
  retryItem,
  setConnectivity,
  setSyncSim,
  syncOutbox,
  useProto,
  type SyncSim,
} from "@/data/demo/store";

const LIFECYCLE = ["saved", "pending", "received", "verified"] as const;

export default function OfflineQueue() {
  const outbox = useProto((s) => s.outbox);
  const connectivity = useProto((s) => s.connectivity);
  const sim = useProto((s) => s.syncSim);
  const waiting = outbox.filter((o) => o.state === "saved" || o.state === "pending").length;
  const failed = outbox.filter((o) => o.state === "failed").length;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Offline Queue"
        subtitle="Reports saved on this device and their delivery status. A report is only “Received” after the server confirms it."
      />
      <ol className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium" aria-label="Report lifecycle">
        {LIFECYCLE.map((s, i) => (
          <li key={s} className="flex items-center gap-2">
            <SyncBadge state={s} />
            {i < LIFECYCLE.length - 1 && (
              <span aria-hidden className="text-fs-muted">
                →
              </span>
            )}
          </li>
        ))}
      </ol>
      {connectivity === "offline" ? (
        <Banner
          tone="offline"
          live
          title="You are offline (simulated)"
          action={<Button onClick={() => setConnectivity("online")}>Go online</Button>}
        >
          {waiting} item{waiting === 1 ? "" : "s"} waiting. Nothing is received until you reconnect.
        </Banner>
      ) : failed > 0 ? (
        <Banner tone="critical" live title={`${failed} item${failed === 1 ? "" : "s"} failed to sync`}>
          Failed items were not received. Retry them below.
        </Banner>
      ) : (
        <Banner tone="info" title="Online (simulated)">
          {waiting} item{waiting === 1 ? "" : "s"} pending. Items send automatically; retry any that fail.
        </Banner>
      )}
      <Card className="mt-5">
        <CardHeader
          title="Prototype simulation controls"
          subtitle="Real sync is not implemented. These switches change what the simulated server does."
        />
        <div className="flex flex-wrap items-end gap-3 p-4">
          <label className="text-xs font-medium text-fs-muted">
            <span className="mb-1 block">Next simulated server response</span>
            <Select value={sim} onChange={(e) => setSyncSim(e.target.value as SyncSim)} className="min-w-56">
              <option value="ok">Acknowledge (success)</option>
              <option value="error">Server error (503)</option>
              <option value="conflict">Conflict (similar report exists)</option>
            </Select>
          </label>
          <Button variant="secondary" onClick={() => setConnectivity(connectivity === "offline" ? "online" : "offline")}>
            <CloudOff aria-hidden className="size-4" />
            {connectivity === "offline" ? "Reconnect" : "Go offline"}
          </Button>
          <Button variant="secondary" onClick={() => syncOutbox()} disabled={connectivity === "offline" || waiting === 0}>
            <RefreshCw aria-hidden className="size-4" />
            Sync now
          </Button>
        </div>
      </Card>
      <Card className="mt-5">
        <CardHeader title={`Queue (${outbox.length})`} />
        {outbox.length === 0 ? (
          <EmptyState title="Nothing saved on this device" body="Submit a help request or damage report to see it here." />
        ) : (
          <ul className="divide-y divide-fs-border">
            {outbox.map((o) => (
              <li key={o.id} className="space-y-2 px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {o.kind === "help" ? "Help request" : "Damage report"}: {o.title}
                  </span>
                  <SyncBadge state={o.state} />
                </div>
                <p className="text-xs text-fs-muted">
                  Saved {fmtDateTime(o.savedAt)} · attempts {o.attempts} · key {o.id.slice(0, 8)}…
                  {o.serverId ? ` · server record ${o.serverId}` : ""}
                </p>
                <p className="text-xs">
                  {SYNC_LABEL[o.state].hint}
                  {o.ackedAt ? ` Acknowledged ${fmtDateTime(o.ackedAt)} (simulated).` : ""}
                </p>
                {o.error && (
                  <p role="alert" className="text-xs font-medium text-fs-critical">
                    {o.error}
                  </p>
                )}
                {o.conflictNote && (
                  <p role="alert" className="text-xs font-medium text-fs-critical">
                    {o.conflictNote}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {(o.state === "failed" || o.state === "saved") && (
                    <Button variant="secondary" className="min-h-9" disabled={connectivity === "offline"} onClick={() => retryItem(o.id)}>
                      Retry now
                    </Button>
                  )}
                  {o.state === "conflict" && (
                    <>
                      <Button variant="secondary" className="min-h-9" onClick={() => resolveConflict(o.id, "server")}>
                        Keep server version
                      </Button>
                      <Button variant="secondary" className="min-h-9" onClick={() => resolveConflict(o.id, "discard")}>
                        Discard mine
                      </Button>
                    </>
                  )}
                  {o.state !== "received" && o.state !== "pending" && (
                    <Button variant="ghost" className="min-h-9" onClick={() => discardItem(o.id)}>
                      Remove from device
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
