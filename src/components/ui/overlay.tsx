"use client";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utilities/cn";

/** Modal dialog, or a side drawer with side="right"/"left". Focus is trapped and Esc closes (Radix). */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  side,
  widthClass = "max-w-lg",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  side?: "right" | "left";
  widthClass?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
        <DialogPrimitive.Content
          className={cn(
            "fs-app fixed z-50 flex max-h-[90vh] flex-col overflow-hidden border border-fs-border bg-fs-surface shadow-lg focus:outline-none",
            side
              ? cn("top-0 h-full w-[88vw] max-w-sm max-h-none rounded-none", side === "right" ? "right-0" : "left-0")
              : cn("left-1/2 top-1/2 w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-fs-lg", widthClass),
          )}
        >
          <div className="flex items-start justify-between gap-3 border-b border-fs-border px-4 py-3">
            <div>
              <DialogPrimitive.Title className="text-base font-semibold text-fs-text">{title}</DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-0.5 text-sm text-fs-muted">{description}</DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="grid size-11 shrink-0 place-items-center rounded-fs-md text-fs-muted hover:bg-fs-bg"
            >
              <X aria-hidden className="size-5" />
            </DialogPrimitive.Close>
          </div>
          <div className="overflow-y-auto p-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Tabs({
  tabs,
  value,
  onValueChange,
  children,
  label,
}: {
  tabs: { value: string; label: string; count?: number }[];
  value: string;
  onValueChange: (v: string) => void;
  children?: ReactNode;
  label: string;
}) {
  return (
    <TabsPrimitive.Root value={value} onValueChange={onValueChange}>
      <TabsPrimitive.List aria-label={label} className="flex gap-1 overflow-x-auto border-b border-fs-border">
        {tabs.map((t) => (
          <TabsPrimitive.Trigger
            key={t.value}
            value={t.value}
            className="-mb-px min-h-11 whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-medium text-fs-muted hover:text-fs-text data-[state=active]:border-fs-action data-[state=active]:text-fs-action"
          >
            {t.label}
            {t.count !== undefined && <span className="ml-1.5 text-xs">({t.count})</span>}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {children}
    </TabsPrimitive.Root>
  );
}
export const TabPanel = TabsPrimitive.Content;

export function Menu({
  trigger,
  children,
  align = "end",
  label,
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: "start" | "end";
  label: string;
}) {
  return (
    <DropdownPrimitive.Root>
      <DropdownPrimitive.Trigger
        aria-label={label}
        className="inline-flex min-h-11 items-center gap-2 rounded-fs-md px-2 hover:bg-fs-bg data-[state=open]:bg-fs-bg"
      >
        {trigger}
      </DropdownPrimitive.Trigger>
      <DropdownPrimitive.Portal>
        <DropdownPrimitive.Content
          align={align}
          sideOffset={4}
          className="fs-app z-50 min-w-48 rounded-fs-md border border-fs-border bg-fs-surface p-1 shadow-md"
        >
          {children}
        </DropdownPrimitive.Content>
      </DropdownPrimitive.Portal>
    </DropdownPrimitive.Root>
  );
}
export function MenuItem({ children, onSelect, href }: { children: ReactNode; onSelect?: () => void; href?: string }) {
  const cls =
    "flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-fs-sm px-3 text-sm text-fs-text outline-none data-[highlighted]:bg-fs-bg";
  return href ? (
    <DropdownPrimitive.Item asChild>
      <a href={href} className={cls}>
        {children}
      </a>
    </DropdownPrimitive.Item>
  ) : (
    <DropdownPrimitive.Item onSelect={onSelect} className={cls}>
      {children}
    </DropdownPrimitive.Item>
  );
}
export const MenuSeparator = () => <DropdownPrimitive.Separator className="my-1 h-px bg-fs-border" />;
