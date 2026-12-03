"use client";
import { KeyRound, LogOut, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Banner } from "@/components/feedback/states";
import { Button, Card, CardHeader, Field, Input, PageHeader } from "@/components/ui/core";
import { Dialog } from "@/components/ui/overlay";
import { resetScenario } from "@/data/demo/store";

function ToggleRow({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3 px-4 py-3 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 accent-[#1764B0]" />
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="text-xs text-fs-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function SettingsPage({ portal }: { portal: "citizen" | "government" }) {
  const gov = portal === "government";
  const [name, setName] = useState(gov ? "Demo Government (simulated)" : "Demo Citizen (simulated)");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState<{ name?: string; phone?: string }>({});
  const [saved, setSaved] = useState(false);
  const [prefs, setPrefs] = useState({ alerts: true, updates: true, recovery: !gov, verification: gov });
  const [confirmReset, setConfirmReset] = useState(false);

  function save() {
    const e: typeof err = {};
    if (name.trim().length < 2) e.name = "Enter a display name of at least 2 characters.";
    if (phone && !/^[0-9+\-\s]{6,20}$/.test(phone)) e.phone = "Use 6–20 digits, spaces, + or -.";
    setErr(e);
    setSaved(Object.keys(e).length === 0);
  }
  const toggle = (k: keyof typeof prefs, label: string, hint?: string) => (
    <ToggleRow key={k} checked={prefs[k]} onChange={(v) => setPrefs({ ...prefs, [k]: v })} label={label} hint={hint} />
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title="Profile & Settings"
        subtitle="Prototype settings. Nothing is stored on a server; account data below is synthetic."
      />
      <Card>
        <CardHeader title={gov ? "Authorized account" : "Personal information"} />
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="space-y-4 p-4"
        >
          <Field label="Display name" required error={err.name}>
            {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <Field label="Email" hint="Synthetic demo address. Managed by sign-in, not editable here.">
            {(p) => <Input {...p} value={`${gov ? "government" : "citizen"}@demo.floodshield.test`} readOnly />}
          </Field>
          {gov ? (
            <Field label="Organization" hint="Role and organization are assigned by an administrator.">
              {(p) => <Input {...p} value="Simulated Flood Authority" readOnly />}
            </Field>
          ) : (
            <Field
              label="Contact phone (optional)"
              hint="Used only by authorized responders for your requests. Do not enter a real number in this prototype."
              error={err.phone}
            >
              {(p) => <Input {...p} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
            </Field>
          )}
          <div className="flex items-center gap-3">
            <Button type="submit">Save changes</Button>
            {saved && (
              <span role="status" className="text-sm font-medium text-fs-success">
                Saved in this prototype session only.
              </span>
            )}
          </div>
        </form>
      </Card>
      <Card>
        <CardHeader title="Notification preferences" subtitle="Simulated. Push/SMS delivery is deferred." />
        <div className="divide-y divide-fs-border">
          {toggle("alerts", "Official alerts", "Always recommended during an active incident.")}
          {toggle("updates", gov ? "Assignment and incident updates" : "Request updates")}
          {gov ? toggle("verification", "Pending verification reminders") : toggle("recovery", "Recovery updates")}
        </div>
      </Card>
      <Card>
        <CardHeader title="Privacy" />
        <ul className="list-disc space-y-1 p-4 pl-8 text-sm">
          <li>Only synthetic data is used in this prototype.</li>
          <li>
            {gov
              ? "Citizen contact details are visible only to authorized roles and every access is audited (planned)."
              : "Your contact details are visible only to authorized responders; donors never see them."}
          </li>
          <li>Reports saved offline stay on this device until sent; sign out clears them on shared devices (planned).</li>
        </ul>
      </Card>
      <Card>
        <CardHeader title="Account security" />
        <div className="flex flex-wrap items-center gap-3 p-4 text-sm">
          <Button variant="secondary" disabled>
            <KeyRound aria-hidden className="size-4" />
            Change password
          </Button>
          <span className="text-fs-muted">Managed by the sign-in service in the real app (not part of this prototype).</span>
        </div>
      </Card>
      <Card>
        <CardHeader title="Session" />
        <div className="flex flex-wrap items-center gap-3 p-4">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center gap-2 rounded-fs-md border border-fs-input px-4 text-sm font-semibold"
          >
            <LogOut aria-hidden className="size-4" />
            Sign out
          </Link>
          <Button variant="secondary" onClick={() => setConfirmReset(true)}>
            <RotateCcw aria-hidden className="size-4" />
            Reset prototype data
          </Button>
        </div>
      </Card>
      <Dialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset prototype data?"
        description="Restores the original synthetic scenario in this browser. Requests you created will be removed."
      >
        <Banner tone="warning" title="Prototype only">
          This does not affect any server.
        </Banner>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              resetScenario();
              setConfirmReset(false);
            }}
          >
            Reset
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
