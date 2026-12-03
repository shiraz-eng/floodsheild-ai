import type { ReactNode } from "react";

/** Shared frame for authentication pages: tokens and spacing, one column, mobile first. The brand header comes from the (auth) layout. */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div>
      <section className="rounded-fs-lg border border-fs-border bg-white p-5 shadow-sm sm:p-6">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-fs-muted">{subtitle}</p>}
        <div className="mt-5">{children}</div>
      </section>
      {footer && <div className="mt-4 text-xs text-fs-muted">{footer}</div>}
    </div>
  );
}
