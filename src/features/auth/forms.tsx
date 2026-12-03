"use client";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, type ComponentProps } from "react";
import {
  decideAccessRequest,
  register,
  requestAccess,
  requestPasswordReset,
  signIn,
  updateDisplayName,
  updatePassword,
} from "@/app/(auth)/actions";
import { Banner } from "@/components/feedback/states";
import { Button, Field, Input, Select, Textarea } from "@/components/ui/core";
import type { FormState } from "@/lib/validation/auth";

/** Result of a server action: an accessible live region (errors are assertive alerts, confirmations are polite status). */
function Feedback({ state }: { state: FormState }) {
  if (state?.error) return <Banner tone="critical" title={state.error} />;
  if (state?.message) return <Banner tone="info" live title={state.message} />;
  return null;
}

function Submit({ pending, children }: { pending: boolean; children: string }) {
  return (
    <Button type="submit" disabled={pending} className="w-full" aria-busy={pending}>
      {pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
      {pending ? "Please wait…" : children}
    </Button>
  );
}

type FieldA11y = { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean };

/** Password field with a visibility toggle (keyboard operable, announced state). Never pre-filled. */
function PasswordInput({ a11y, name, autoComplete }: { a11y: FieldA11y; name: string; autoComplete: "current-password" | "new-password" }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...a11y} name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required className="pr-12" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-pressed={show}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-fs-md text-fs-muted hover:bg-fs-bg"
      >
        {show ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
      </button>
    </div>
  );
}

const fe = (s: FormState, k: string) => s?.fieldErrors?.[k] ?? null;
const textProps = (a11y: FieldA11y): ComponentProps<typeof Input> => ({ ...a11y, required: true });

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} noValidate className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Feedback state={state} />
      <Field label="Email" required>
        {(p) => <Input {...textProps(p)} name="email" type="email" autoComplete="username" inputMode="email" />}
      </Field>
      <Field label="Password" required>
        {(p) => <PasswordInput a11y={p} name="password" autoComplete="current-password" />}
      </Field>
      <Submit pending={pending}>Sign in</Submit>
      <p className="flex flex-wrap justify-between gap-2 text-sm">
        <Link href="/forgot-password" className="font-medium text-fs-action underline">
          Forgot password?
        </Link>
        <Link href="/register" className="font-medium text-fs-action underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, undefined);
  return (
    <form action={action} noValidate className="space-y-4">
      <Feedback state={state} />
      <Field label="Full name" required error={fe(state, "displayName")}>
        {(p) => <Input {...textProps(p)} name="displayName" autoComplete="name" />}
      </Field>
      <Field label="Email" required error={fe(state, "email")}>
        {(p) => <Input {...textProps(p)} name="email" type="email" autoComplete="email" inputMode="email" />}
      </Field>
      <Field label="Password" required hint="At least 10 characters. A long passphrase is best." error={fe(state, "password")}>
        {(p) => <PasswordInput a11y={p} name="password" autoComplete="new-password" />}
      </Field>
      <Field label="Confirm password" required error={fe(state, "confirm")}>
        {(p) => <PasswordInput a11y={p} name="confirm" autoComplete="new-password" />}
      </Field>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Account type</legend>
        {[
          ["citizen", "Citizen", "View alerts and shelters, request help, report damage."],
          ["donor", "Donor", "View verified needs and track your pledges. No access to citizen personal data."],
        ].map(([v, label, hint]) => (
          <label key={v} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-fs-md border border-fs-border p-3 text-sm">
            <input type="radio" name="accountType" value={v} defaultChecked={v === "citizen"} className="mt-1 size-4 accent-[#1764B0]" />
            <span>
              <span className="block font-medium">{label}</span>
              <span className="text-xs text-fs-muted">{hint}</span>
            </span>
          </label>
        ))}
        {fe(state, "accountType") && (
          <p role="alert" className="text-xs font-medium text-fs-critical">
            {fe(state, "accountType")}
          </p>
        )}
        <p className="text-xs text-fs-muted">
          Government and Rescue/NGO staff cannot self-register. Sign up as a citizen, then request staff access for your organization.
        </p>
      </fieldset>
      <Submit pending={pending}>Create account</Submit>
      <p className="text-sm">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-fs-action underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, undefined);
  return (
    <form action={action} noValidate className="space-y-4">
      <Feedback state={state} />
      <Field label="Email" required error={fe(state, "email")}>
        {(p) => <Input {...textProps(p)} name="email" type="email" autoComplete="email" inputMode="email" />}
      </Field>
      <Submit pending={pending}>Send reset link</Submit>
      <p className="text-sm">
        <Link href="/login" className="font-medium text-fs-action underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(updatePassword, undefined);
  return (
    <form action={action} noValidate className="space-y-4">
      <Feedback state={state} />
      <Field label="New password" required hint="At least 10 characters." error={fe(state, "password")}>
        {(p) => <PasswordInput a11y={p} name="password" autoComplete="new-password" />}
      </Field>
      <Field label="Confirm new password" required error={fe(state, "confirm")}>
        {(p) => <PasswordInput a11y={p} name="confirm" autoComplete="new-password" />}
      </Field>
      <Submit pending={pending}>Change password</Submit>
    </form>
  );
}

export function DisplayNameForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState(updateDisplayName, undefined);
  return (
    <form action={action} noValidate className="space-y-3">
      <Feedback state={state} />
      <Field label="Display name" required error={fe(state, "displayName")}>
        {(p) => <Input {...textProps(p)} name="displayName" defaultValue={current} autoComplete="name" />}
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save name"}
      </Button>
    </form>
  );
}

export function AccessRequestForm({ orgs }: { orgs: { id: string; name: string; kind: string }[] }) {
  const [state, action, pending] = useActionState(requestAccess, undefined);
  const [org, setOrg] = useState("");
  const kind = orgs.find((o) => o.id === org)?.kind;
  const role = kind === "government_agency" ? "government" : kind ? "rescue_ngo" : "";
  return (
    <form action={action} noValidate className="space-y-4">
      <Feedback state={state} />
      <Field label="Organization" required error={fe(state, "organizationId")}>
        {(p) => (
          <Select {...p} name="organizationId" value={org} onChange={(e) => setOrg(e.target.value)} required>
            <option value="">Select an organization…</option>
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.kind.replace("_", " ")})
              </option>
            ))}
          </Select>
        )}
      </Field>
      <input type="hidden" name="requestedRole" value={role} />
      {role && (
        <p className="text-xs text-fs-muted">
          Access requested: <strong>{role === "government" ? "Government staff" : "Rescue/NGO responder"}</strong>. Requests are reviewed by
          an authorized coordinator.
        </p>
      )}
      <Field
        label="Your role and why you need access"
        required
        hint="Shown to the reviewing coordinator only."
        error={fe(state, "justification")}
      >
        {(p) => <Textarea {...p} name="justification" required maxLength={1000} />}
      </Field>
      <Submit pending={pending}>Submit request</Submit>
    </form>
  );
}

export function DecisionForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(decideAccessRequest, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <Feedback state={state} />
      <Field label="Decision note (optional)">{(p) => <Textarea {...p} name="note" maxLength={500} className="min-h-16" />}</Field>
      <div className="flex gap-2">
        <Button type="submit" name="decision" value="approve" disabled={pending}>
          Approve
        </Button>
        <Button type="submit" name="decision" value="reject" variant="secondary" disabled={pending}>
          Reject
        </Button>
      </div>
    </form>
  );
}
