"use client";
import Link from "next/link";
import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, Info, MinusCircle, XCircle, type LucideIcon } from "lucide-react";
import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utilities/cn";

// ---- Button ----------------------------------------------------------------------------------------------------
type Variant = "primary" | "secondary" | "danger" | "ghost";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-fs-action text-white hover:bg-fs-action-hover disabled:bg-fs-muted/60",
  secondary: "bg-fs-surface text-fs-text border border-fs-input hover:bg-fs-bg disabled:text-fs-muted",
  danger: "bg-fs-critical text-white hover:bg-red-800 disabled:bg-fs-muted/60",
  ghost: "text-fs-action hover:bg-fs-info-bg",
};
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-fs-md px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed";

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }>(function Button(
  { variant = "primary", className, type = "button", ...p },
  ref,
) {
  return <button ref={ref} type={type} className={cn(BTN, VARIANTS[variant], className)} {...p} />;
});

export function LinkButton({
  href,
  variant = "primary",
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={cn(BTN, VARIANTS[variant], className)}>
      {children}
    </Link>
  );
}

// ---- Layout atoms ----------------------------------------------------------------------------------------------
export function Card({
  className,
  children,
  as: Tag = "section",
  ...p
}: { className?: string; children: ReactNode; as?: "section" | "div" | "article" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("rounded-fs-lg border border-fs-border bg-fs-surface", className)} {...p}>
      {children}
    </Tag>
  );
}
export function CardHeader({ title, action, subtitle }: { title: ReactNode; action?: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-fs-border px-4 py-3">
      <div>
        <h2 className="text-sm font-semibold text-fs-text">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-fs-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-fs-text">{title}</h1>
        {subtitle && <p className="mt-1 max-w-3xl text-sm text-fs-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---- Tags: never color-only (icon + text) ----------------------------------------------------------------------
type Tone = "critical" | "warning" | "success" | "info" | "neutral";
const TONES: Record<Tone, { cls: string; icon: LucideIcon }> = {
  critical: { cls: "bg-fs-critical-bg text-fs-critical border-red-200", icon: AlertOctagon },
  warning: { cls: "bg-fs-warning-bg text-fs-warning border-amber-200", icon: AlertTriangle },
  success: { cls: "bg-fs-success-bg text-fs-success border-green-200", icon: CheckCircle2 },
  info: { cls: "bg-fs-info-bg text-fs-info border-sky-200", icon: Info },
  neutral: { cls: "bg-fs-bg text-fs-muted border-fs-border", icon: MinusCircle },
};
export function Tag({
  tone = "neutral",
  children,
  icon,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  icon?: LucideIcon | false;
  className?: string;
}) {
  const T = TONES[tone];
  const Icon = icon === false ? null : (icon ?? T.icon);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-fs-sm border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        T.cls,
        className,
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {children}
    </span>
  );
}

const SEV: Record<string, [Tone, string]> = {
  critical: ["critical", "Critical"],
  warning: ["warning", "Warning"],
  advisory: ["info", "Advisory"],
  info: ["info", "Information"],
  high: ["critical", "High"],
  medium: ["warning", "Medium"],
  low: ["success", "Low"],
  moderate: ["warning", "Moderate"],
};
export function SeverityTag({ level }: { level: string }) {
  const [tone, label] = SEV[level] ?? ["neutral", level];
  return <Tag tone={tone}>{label}</Tag>;
}

const STATUS: Record<string, [Tone, string, LucideIcon?]> = {
  received: ["info", "Received", CheckCircle2],
  under_review: ["warning", "In review", Clock],
  verified: ["success", "Verified"],
  assigned: ["info", "Assigned"],
  resolved: ["success", "Resolved"],
  rejected: ["critical", "Rejected", XCircle],
  unverified: ["neutral", "Unverified"],
  draft: ["neutral", "Draft"],
  active: ["success", "Active"],
  advisory: ["info", "Advisory"],
  past: ["neutral", "Past"],
  expired: ["neutral", "Expired"],
  proposed: ["info", "Proposed"],
  accepted: ["info", "Accepted"],
  en_route: ["warning", "En route"],
  completed: ["success", "Completed"],
  declined: ["critical", "Declined"],
  open: ["success", "Open"],
  near_full: ["warning", "Near full"],
  full: ["critical", "Full"],
  closed: ["neutral", "Closed"],
  responding: ["warning", "Responding"],
  monitoring: ["info", "Monitoring"],
  reported: ["neutral", "Reported"],
  assessed: ["info", "Assessed"],
  assistance_planned: ["warning", "Assistance planned"],
  delivered: ["success", "Delivered"],
  planned: ["neutral", "Planned"],
  in_transit: ["warning", "In transit"],
  available: ["success", "Available"],
  engaged: ["warning", "Engaged"],
  standby: ["neutral", "Standby"],
  deployed: ["warning", "Deployed"],
  unavailable: ["critical", "Unavailable"],
};
export function StatusTag({ status }: { status: string }) {
  const [tone, label, icon] = STATUS[status] ?? ["neutral", status.replace(/_/g, " ")];
  return (
    <Tag tone={tone} icon={icon}>
      {label}
    </Tag>
  );
}

// ---- KPI & timeline --------------------------------------------------------------------------------------------
export function Kpi({ value, label, tone = "neutral", href }: { value: ReactNode; label: string; tone?: Tone; href?: string }) {
  const color = {
    critical: "text-fs-critical",
    warning: "text-fs-warning",
    success: "text-fs-success",
    info: "text-fs-info",
    neutral: "text-fs-text",
  }[tone];
  const body = (
    <>
      <div className={cn("text-2xl font-semibold tabular-nums", color)}>{value}</div>
      <div className="mt-1 text-xs text-fs-muted">{label}</div>
    </>
  );
  const cls = "block rounded-fs-lg border border-fs-border bg-fs-surface p-4";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-fs-action")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Timeline({ items }: { items: { at: string; label: string; by: string; note?: string }[] }) {
  return (
    <ol className="relative ml-2 border-l border-fs-border">
      {items.map((e, i) => (
        <li key={i} className="mb-4 ml-4 last:mb-0">
          <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full border-2 border-fs-surface bg-fs-action" aria-hidden />
          <div className="text-sm font-medium text-fs-text">{e.label}</div>
          <div className="text-xs text-fs-muted">
            {e.at} · {e.by}
          </div>
          {e.note && <div className="mt-1 text-xs text-fs-text">{e.note}</div>}
        </li>
      ))}
    </ol>
  );
}

// ---- Form fields -----------------------------------------------------------------------------------------------
const CONTROL =
  "min-h-11 w-full rounded-fs-md border border-fs-input bg-fs-surface px-3 py-2 text-sm text-fs-text placeholder:text-fs-muted disabled:bg-fs-bg aria-[invalid=true]:border-fs-critical";
export function Field({
  label,
  hint,
  error,
  required,
  children,
  id,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  children: (p: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  const desc = [hint ? `${fid}-hint` : null, error ? `${fid}-err` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={fid} className="block text-sm font-medium text-fs-text">
        {label}
        {required && (
          <span className="text-fs-critical" aria-hidden>
            {" "}
            *
          </span>
        )}
        {required && <span className="sr-only"> (required)</span>}
      </label>
      {children({ id: fid, "aria-describedby": desc, "aria-invalid": error ? true : undefined })}
      {hint && (
        <p id={`${fid}-hint`} className="text-xs text-fs-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fid}-err`} role="alert" className="text-xs font-medium text-fs-critical">
          {error}
        </p>
      )}
    </div>
  );
}
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(CONTROL, className)} {...p} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...p },
  ref,
) {
  return <textarea ref={ref} className={cn(CONTROL, "min-h-24", className)} {...p} />;
});
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...p }, ref) {
  return <select ref={ref} className={cn(CONTROL, className)} {...p} />;
});
