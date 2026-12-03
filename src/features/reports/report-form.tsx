"use client";
// One form for Emergency Help Request and Damage Reporting. Validates, reviews, saves on device, then (simulated) syncs.
import { MapPin, Paperclip } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Banner, SYNC_LABEL, SyncBadge } from "@/components/feedback/states";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/core";
import { Dialog } from "@/components/ui/overlay";
import { scenario } from "@/data/demo/scenario";
import { submitReport, useProto } from "@/data/demo/store";
import { DAMAGE_CATEGORIES, damageReportSchema, fieldErrors, HELP_CATEGORIES, helpRequestSchema } from "@/lib/validation/reports";

const CONFIG = {
  help: {
    title: "Emergency Help Request",
    subtitle:
      "Report an emergency and ask for assistance. A responder team reviews requests; submitting does not guarantee rescue or dispatch.",
    categories: HELP_CATEGORIES,
    cta: "Review request",
    people: true,
    listHref: "/citizen/requests",
  },
  damage: {
    title: "Damage Report",
    subtitle:
      "Report flood damage to your home, street or utilities. Reports help assess recovery needs; they are verified by authorized staff.",
    categories: DAMAGE_CATEGORIES,
    cta: "Review report",
    people: false,
    listHref: "/citizen/recovery",
  },
} as const;

export function ReportForm({ kind }: { kind: "help" | "damage" }) {
  const cfg = CONFIG[kind];
  const connectivity = useProto((s) => s.connectivity);
  const [v, setV] = useState({ category: "", areaId: "", location: "", description: "", people: "1" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);
  const item = useProto((s) => s.outbox.find((o) => o.id === sentId), [sentId]);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));

  function validate() {
    // Same schemas the server will use (src/lib/validation/reports.ts).
    const result = kind === "help" ? helpRequestSchema.safeParse(v) : damageReportSchema.safeParse(v);
    const e = result.success ? {} : fieldErrors(result.error.issues);
    setErr(e);
    return result.success;
  }
  const send = () => {
    setReview(false);
    setSentId(
      submitReport({
        kind,
        category: v.category,
        areaId: v.areaId,
        location: v.location.trim(),
        description: v.description.trim(),
        people: Number(v.people) || 0,
      }),
    );
  };

  if (sentId && item) {
    const s = SYNC_LABEL[item.state];
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title={cfg.title} />
        <Card>
          <CardHeader title="Submission status" action={<SyncBadge state={item.state} />} />
          <div className="space-y-4 p-4" aria-live="polite">
            <p className="text-sm">
              <strong>{s.label}.</strong> {s.hint}
            </p>
            {item.state === "saved" && (
              <Banner tone="offline" title="Saved on this device only">
                You are offline (simulated). This report has <u>not</u> been received. It will send when you reconnect.
              </Banner>
            )}
            {item.state === "received" && (
              <Banner tone="info" title={`Received by server as ${item.serverId}`}>
                Server acknowledgment received (simulated). Authorized staff will review it. This does not guarantee a response time or
                dispatch.
              </Banner>
            )}
            {(item.state === "failed" || item.state === "conflict") && (
              <Banner tone="critical" title={SYNC_LABEL[item.state].label}>
                {item.error ?? item.conflictNote} Open the Offline Queue to retry or resolve.
              </Banner>
            )}
            <p className="text-xs text-fs-muted">Prototype note: synchronization is simulated; no data leaves your browser.</p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setSentId(null);
                  setV({ category: "", areaId: "", location: "", description: "", people: "1" });
                }}
              >
                Submit another
              </Button>
              <Link href="/citizen/offline" className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-fs-action">
                Offline queue
              </Link>
              <Link href={cfg.listHref} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-fs-action">
                {kind === "help" ? "My requests" : "Recovery assistance"}
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={cfg.title} subtitle={cfg.subtitle} />
      {kind === "help" && (
        <div className="mb-4">
          <Banner tone="warning" title="In immediate danger?">
            Call your local emergency number first. This prototype does not contact emergency services.
          </Banner>
        </div>
      )}
      {connectivity === "offline" && (
        <div className="mb-4">
          <Banner tone="offline" live title="You are offline (simulated)">
            You can still fill this in. It will be saved on your device and only counts as received after you reconnect and the server
            confirms.
          </Banner>
        </div>
      )}
      <Card>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (validate()) setReview(true);
          }}
          className="space-y-5 p-4"
        >
          <Field label={kind === "help" ? "Type of help" : "Damage category"} required error={err.category}>
            {(p) => (
              <Select {...p} value={v.category} onChange={set("category")}>
                <option value="">Select…</option>
                {cfg.categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Your area" required error={err.areaId}>
            {(p) => (
              <Select {...p} value={v.areaId} onChange={set("areaId")}>
                <option value="">Select…</option>
                {scenario.areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Location" required hint="Street, landmark or what you can see nearby." error={err.location}>
            {(p) => (
              <div className="flex gap-2">
                <Input {...p} value={v.location} onChange={set("location")} placeholder="e.g. Elm Street 14, near the bridge" />
                <Button
                  variant="secondary"
                  aria-label="Use my location (simulated)"
                  onClick={() => {
                    setV((x) => ({ ...x, location: "Near Elm Street, Riverside (simulated location)", areaId: x.areaId || "a-riverside" }));
                  }}
                >
                  <MapPin aria-hidden className="size-4" />
                  <span className="hidden sm:inline">Use my location</span>
                </Button>
              </div>
            )}
          </Field>
          <Field label="Describe the situation" required error={err.description}>
            {(p) => <Textarea {...p} value={v.description} onChange={set("description")} />}
          </Field>
          {cfg.people && (
            <Field label="Number of people affected" required error={err.people}>
              {(p) => (
                <Input
                  {...p}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={500}
                  value={v.people}
                  onChange={set("people")}
                  className="max-w-32"
                />
              )}
            </Field>
          )}
          <div className="rounded-fs-md border border-dashed border-fs-input p-3 text-sm text-fs-muted">
            <Paperclip aria-hidden className="mr-1 inline size-4" />
            Photo or file attachments are <strong>deferred</strong> (not in the MVP). Describe what you see in the text.
          </div>
          <p className="text-xs text-fs-muted">
            Do not enter real personal data in this prototype. Contact details are not collected in this demo.
          </p>
          <Button type="submit" className="w-full sm:w-auto">
            {cfg.cta}
          </Button>
        </form>
      </Card>

      <Dialog
        open={review}
        onOpenChange={setReview}
        title={`Review your ${kind === "help" ? "request" : "report"}`}
        description="Check the details, then confirm."
      >
        <dl className="space-y-2 text-sm">
          <div>
            <dt className="text-xs text-fs-muted">Category</dt>
            <dd className="font-medium">{v.category}</dd>
          </div>
          <div>
            <dt className="text-xs text-fs-muted">Area / location</dt>
            <dd className="font-medium">
              {scenario.areas.find((a) => a.id === v.areaId)?.name} · {v.location}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-fs-muted">Description</dt>
            <dd>{v.description}</dd>
          </div>
          {cfg.people && (
            <div>
              <dt className="text-xs text-fs-muted">People affected</dt>
              <dd className="font-medium">{v.people}</dd>
            </div>
          )}
        </dl>
        <p className="mt-4 rounded-fs-md bg-fs-bg p-3 text-xs text-fs-text">
          {connectivity === "offline"
            ? "You are offline: this will be saved on your device and sent later. It is not received until the server confirms."
            : "It is saved on your device first, then sent. It counts as received only after the server confirms."}
          {kind === "help" && " Submitting does not guarantee rescue or emergency dispatch."}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setReview(false)}>
            Edit
          </Button>
          <Button onClick={send}>{connectivity === "offline" ? "Save on device" : "Save and send"}</Button>
        </div>
      </Dialog>
    </div>
  );
}
