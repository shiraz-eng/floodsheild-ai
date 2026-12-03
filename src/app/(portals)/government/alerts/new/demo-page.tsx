"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { OfficialAlertCard } from "@/components/shared/domain";
import { Banner } from "@/components/feedback/states";
import { Button, Card, CardHeader, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/core";
import { Dialog } from "@/components/ui/overlay";
import { scenario } from "@/data/demo/scenario";
import type { FloodAlert, Severity } from "@/types/domain";
import { publishAlert } from "@/data/demo/store";

export default function CreateAlert() {
  const router = useRouter();
  const [v, setV] = useState({
    title: "",
    severity: "warning" as Severity,
    areaId: "",
    body: "",
    instructions: "",
    source: "Simulated Flood Authority",
    expires: "",
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [auth, setAuth] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));

  function validate(publish: boolean) {
    const e: Record<string, string> = {};
    if (v.title.trim().length < 5) e.title = "Enter a title of at least 5 characters.";
    if (!v.areaId) e.areaId = "Choose the affected area.";
    if (v.body.trim().length < 10) e.body = "Summarize the situation in at least 10 characters.";
    if (!v.instructions.trim()) e.instructions = "Add at least one official instruction (one per line).";
    if (!v.source.trim()) e.source = "Issuing authority is required.";
    if (publish && !auth) e.auth = "Confirm human authorization to publish.";
    setErr(e);
    return Object.keys(e).length === 0;
  }
  const lines = v.instructions
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const preview: FloodAlert = {
    id: "AL-NEW",
    title: v.title || "Alert title",
    severity: v.severity,
    status: "active",
    areaId: v.areaId || "a-riverside",
    source: v.source,
    publishedAt: scenario.now,
    expiresAt: v.expires ? new Date(v.expires).toISOString() : null,
    updatedAt: scenario.now,
    body: v.body || "Alert summary appears here.",
    instructions: lines,
    shelterIds: [],
    verification: "verified",
  };
  const submit = (asDraft: boolean) => {
    publishAlert({
      title: v.title.trim(),
      severity: v.severity,
      areaId: v.areaId,
      body: v.body.trim(),
      instructions: lines,
      source: v.source.trim(),
      expiresAt: v.expires ? new Date(v.expires).toISOString() : null,
      asDraft,
    });
    router.push("/government/alerts");
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Create & Review Alert"
        subtitle="Compose, preview and — only after explicit human authorization — publish an official alert."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Alert details" />
          <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-4 p-4">
            <Field label="Title" required error={err.title}>
              {(p) => <Input {...p} value={v.title} onChange={set("title")} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Severity" required>
                {(p) => (
                  <Select {...p} value={v.severity} onChange={set("severity")}>
                    <option value="critical">Critical</option>
                    <option value="warning">Warning</option>
                    <option value="advisory">Advisory</option>
                    <option value="info">Information</option>
                  </Select>
                )}
              </Field>
              <Field label="Affected area" required error={err.areaId}>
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
            </div>
            <Field label="Summary" required error={err.body}>
              {(p) => <Textarea {...p} value={v.body} onChange={set("body")} />}
            </Field>
            <Field label="Official instructions" required hint="One instruction per line." error={err.instructions}>
              {(p) => <Textarea {...p} value={v.instructions} onChange={set("instructions")} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Issuing authority" required error={err.source}>
                {(p) => <Input {...p} value={v.source} onChange={set("source")} />}
              </Field>
              <Field label="Expires (optional)" hint="Prototype field; not in the data model yet.">
                {(p) => <Input {...p} type="datetime-local" value={v.expires} onChange={set("expires")} />}
              </Field>
            </div>
            <div className="rounded-fs-md border border-fs-input p-3">
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={auth}
                  onChange={(e) => setAuth(e.target.checked)}
                  aria-describedby="auth-help"
                  className="mt-0.5 size-5 accent-[#1764B0]"
                />
                <span>
                  <span className="font-semibold">I am authorized to publish this official alert.</span>
                  <span id="auth-help" className="block text-xs text-fs-muted">
                    Publishing makes it visible to citizens. AI guidance can never publish alerts.
                  </span>
                </span>
              </label>
              {err.auth && (
                <p role="alert" className="mt-2 text-xs font-medium text-fs-critical">
                  {err.auth}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  if (validate(false)) submit(true);
                }}
              >
                Save draft
              </Button>
              <Button
                onClick={() => {
                  if (validate(true)) setConfirm(true);
                }}
              >
                Review &amp; publish
              </Button>
            </div>
          </form>
        </Card>
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader title="Citizen preview" subtitle="How citizens will see it" />
            <div className="p-4">
              <OfficialAlertCard alert={preview} />
              {lines.length > 0 && (
                <ol className="mt-3 list-decimal space-y-1 pl-6 text-sm">
                  {lines.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ol>
              )}
            </div>
          </Card>
        </div>
      </div>
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Publish this official alert?"
        description="This action is recorded in the audit log and is visible to citizens."
      >
        <Banner tone="warning" title={`${v.title} · ${v.severity}`}>
          Prototype: publishing only changes data in this browser.
        </Banner>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(false)}>
            Back
          </Button>
          <Button onClick={() => submit(false)}>Publish alert</Button>
        </div>
      </Dialog>
    </div>
  );
}
