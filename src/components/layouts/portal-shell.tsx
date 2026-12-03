"use client";
import { Bell, ChevronLeft, ChevronRight, CloudOff, LogOut, Menu as MenuIcon, UserCircle2, Wifi, Repeat } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { useState } from "react";
import { cn } from "@/lib/utilities/cn";
import { hydrate, setConnectivity, useProto } from "@/data/demo/store";
import { Dialog, Menu, MenuItem, MenuSeparator } from "@/components/ui/overlay";
import { SimulatedMark } from "@/components/feedback/states";
import { CITIZEN_NAV, DONOR_NAV, GOV_NAV, RESCUE_NAV, type NavItem } from "@/components/layouts/nav-config";
import { PORTAL_INFO, PORTALS, type Portal } from "@/lib/routes";
import { signOut } from "@/app/(auth)/actions";
import { clearLocalUserState } from "@/lib/auth/client-state";

/** Verified identity from the server session (real mode). Absent in explicit demo mode. Display only: never used for authorization. */
export interface ShellIdentity {
  displayName: string;
  roleLabel: string;
  organization: string | null;
}

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-white">
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="size-7 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2.5 4.5 5.4v6.2c0 4.5 3 8.2 7.5 9.9 4.5-1.7 7.5-5.4 7.5-9.9V5.4L12 2.5Z" />
        <path d="M7.5 12.5c1.2-1.4 2.3-1.4 3.5 0s2.3 1.4 3.5 0 1.9-1.1 2.5-.5M7.5 9.5c1.2-1.4 2.3-1.4 3.5 0s2.3 1.4 3.5 0 1.9-1.1 2.5-.5" />
      </svg>
      {!compact && (
        <span className="text-[15px] font-semibold tracking-tight">
          FloodShield <span className="font-normal opacity-80">AI</span>
        </span>
      )}
    </span>
  );
}

function NavList({ items, collapsed, onNavigate }: { items: NavItem[]; collapsed?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const isActive = (href: string, i: number) => (i === 0 ? path === href : path === href || path.startsWith(`${href}/`));
  return (
    <nav aria-label="Primary" className="flex-1 space-y-0.5 overflow-y-auto px-2 py-2">
      {items.map((it, i) => {
        const showGroup = it.group && it.group !== items[i - 1]?.group;
        const active = isActive(it.href, i);
        return (
          <div key={it.href}>
            {showGroup && !collapsed && (
              <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-fs-sidebar-text/70">{it.group}</p>
            )}
            {showGroup && collapsed && <div className="mx-3 my-2 h-px bg-white/10" />}
            <Link
              href={it.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              title={collapsed ? it.label : undefined}
              className={cn(
                "relative flex min-h-11 items-center gap-3 rounded-fs-md px-3 text-sm font-medium text-fs-sidebar-text hover:bg-white/10 hover:text-white",
                active && "bg-fs-sidebar-active text-white",
                collapsed && "justify-center px-0",
              )}
            >
              {active && <span aria-hidden className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-white" />}
              <it.icon aria-hidden className="size-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{it.label}</span>}
              {collapsed && <span className="sr-only">{it.label}</span>}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}

function crumbs(path: string, portal: Portal): { href: string; label: string }[] {
  const parts = path.split("/").filter(Boolean);
  const out = [{ href: `/${portal}`, label: PORTAL_INFO[portal].label }];
  let acc = `/${portal}`;
  for (const p of parts.slice(1)) {
    acc += `/${p}`;
    out.push({
      href: acc,
      label: decodeURIComponent(p)
        .replace(/-/g, " ")
        .replace(/^\w/, (c) => c.toUpperCase()),
    });
  }
  return out;
}

const NAV: Record<Portal, NavItem[]> = { citizen: CITIZEN_NAV, government: GOV_NAV, rescue: RESCUE_NAV, donor: DONOR_NAV };

export function PortalShell({ portal, identity, children }: { portal: Portal; identity?: ShellIdentity; children: ReactNode }) {
  const nav = NAV[portal];
  const signOutForm = useRef<HTMLFormElement>(null);
  const hasNotifications = portal === "citizen" || portal === "government";
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const connectivity = useProto((s) => s.connectivity);
  const unread = useProto((s) => s.data.notifications.filter((n) => n.portal === portal && !n.read).length, [portal]);
  const pending = useProto(
    (s) => s.outbox.filter((o) => o.state === "saved" || o.state === "pending" || o.state === "failed" || o.state === "conflict").length,
  );
  const incident = useProto((s) => s.data.incident);
  useEffect(() => hydrate(), []);
  const trail = crumbs(path, portal);
  const offline = connectivity === "offline";

  return (
    <div className="flex min-h-[calc(100vh-var(--fs-banner,0px))]">
      <a
        href="#main"
        className="sr-only z-50 rounded-fs-md bg-fs-surface px-4 py-2 text-sm font-semibold text-fs-action focus:not-sr-only focus:absolute focus:left-2 focus:top-2"
      >
        Skip to main content
      </a>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col bg-fs-sidebar transition-[width] md:flex",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className={cn("flex h-14 items-center border-b border-white/10", collapsed ? "justify-center" : "px-4")}>
          <Link href={`/${portal}`} aria-label="FloodShield AI home">
            <Logo compact={collapsed} />
          </Link>
        </div>
        <NavList items={nav} collapsed={collapsed} />
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-pressed={collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex min-h-11 items-center justify-center gap-2 border-t border-white/10 text-xs text-fs-sidebar-text hover:bg-white/10"
        >
          {collapsed ? (
            <ChevronRight aria-hidden className="size-4" />
          ) : (
            <>
              <ChevronLeft aria-hidden className="size-4" />
              Collapse
            </>
          )}
        </button>
      </aside>

      {/* Mobile nav drawer */}
      <Dialog open={mobile} onOpenChange={setMobile} title="Navigation" side="left">
        <div className="-m-4 bg-fs-sidebar">
          <div className="flex h-14 items-center px-4">
            <Logo />
          </div>
          <NavList items={nav} onNavigate={() => setMobile(false)} />
        </div>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-fs-border bg-fs-surface">
          <div className="flex min-h-14 flex-wrap items-center gap-2 px-3 py-1 md:px-5">
            <button
              type="button"
              onClick={() => setMobile(true)}
              aria-label="Open navigation"
              className="grid size-11 place-items-center rounded-fs-md hover:bg-fs-bg md:hidden"
            >
              <MenuIcon aria-hidden className="size-5" />
            </button>
            <nav aria-label="Breadcrumb" className="hidden min-w-0 flex-1 md:block">
              <ol className="flex flex-wrap items-center gap-1 text-sm text-fs-muted">
                {trail.map((c, i) => (
                  <li key={c.href} className="flex items-center gap-1">
                    {i > 0 && <span aria-hidden>/</span>}
                    {i === trail.length - 1 ? (
                      <span aria-current="page" className="font-medium text-fs-text">
                        {c.label}
                      </span>
                    ) : (
                      <Link href={c.href} className="hover:underline">
                        {c.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
            <div className="min-w-0 flex-1 md:hidden">
              <p className="truncate text-sm font-semibold">{PORTAL_INFO[portal].label}</p>
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              <span className="text-xs text-fs-muted">Incident</span>
              <span className="rounded-fs-sm border border-fs-border bg-fs-bg px-2 py-1 text-xs font-medium">
                {incident.id} · {incident.name}
              </span>
              <SimulatedMark>Scenario</SimulatedMark>
            </div>
            <button
              type="button"
              onClick={() => setConnectivity(offline ? "online" : "offline")}
              aria-pressed={offline}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-fs-md border px-3 text-xs font-semibold",
                offline ? "border-fs-input bg-fs-bg text-fs-text" : "border-green-200 bg-fs-success-bg text-fs-success",
              )}
              title="Simulation toggle: switches the prototype between online and offline"
            >
              {offline ? <CloudOff aria-hidden className="size-4" /> : <Wifi aria-hidden className="size-4" />}
              {offline ? "Offline" : "Online"}
              <span className="hidden sm:inline">&nbsp;(simulated)</span>
            </button>
            {hasNotifications && (
              <Link
                href={`/${portal}/notifications`}
                aria-label={`Notifications, ${unread} unread`}
                className="relative grid size-11 place-items-center rounded-fs-md hover:bg-fs-bg"
              >
                <Bell aria-hidden className="size-5" />
                {unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-fs-critical px-1 text-[10px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </Link>
            )}
            <Menu
              label="Account menu"
              trigger={
                <>
                  <UserCircle2 aria-hidden className="size-6" />
                  <span className="hidden text-sm font-medium sm:inline">
                    {identity ? identity.displayName : `Demo ${PORTAL_INFO[portal].label.replace(" Portal", "")}`}
                  </span>
                </>
              }
            >
              {identity ? (
                <>
                  <p className="px-3 pb-1 pt-2 text-sm font-semibold">{identity.displayName}</p>
                  <p className="px-3 pb-2 text-xs text-fs-muted">
                    {identity.roleLabel}
                    {identity.organization ? ` · ${identity.organization}` : ""}
                  </p>
                  <MenuItem href="/account">Account &amp; security</MenuItem>
                </>
              ) : (
                <>
                  {hasNotifications && <MenuItem href={`/${portal}/settings`}>Profile &amp; settings</MenuItem>}
                  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-fs-muted">
                    Demo only · not authorization
                  </p>
                  {PORTALS.filter((p) => p !== portal).map((p) => (
                    <MenuItem key={p} href={`/${p}`}>
                      <Repeat aria-hidden className="size-4" />
                      Open {PORTAL_INFO[p].label}
                    </MenuItem>
                  ))}
                </>
              )}
              <MenuSeparator />
              {identity ? (
                <MenuItem
                  onSelect={() => {
                    clearLocalUserState(); // wipe user-specific browser state before the session ends
                    signOutForm.current?.requestSubmit();
                  }}
                >
                  <LogOut aria-hidden className="size-4" />
                  Sign out
                </MenuItem>
              ) : (
                <MenuItem href="/login">
                  <LogOut aria-hidden className="size-4" />
                  Sign in page
                </MenuItem>
              )}
            </Menu>
            <form ref={signOutForm} action={signOut} className="hidden" aria-hidden />
          </div>
          {identity && (
            <p className="border-t border-fs-border bg-fs-warning-bg px-4 py-1.5 text-xs text-fs-text">
              Signed in as <strong>{identity.roleLabel}</strong>. Screens still show a <strong>simulated scenario</strong> until live data
              is connected; nothing here is real or live.
            </p>
          )}
          {offline && (
            <div
              role="status"
              className="flex flex-wrap items-center gap-2 border-t border-fs-input bg-fs-bg px-4 py-2 text-sm text-fs-text"
            >
              <CloudOff aria-hidden className="size-4" />
              <strong>You are offline (simulated).</strong> Reports are saved on this device and are <u>not received</u> until you reconnect
              and the server confirms.
              {pending > 0 && (
                <Link href={`/citizen/offline`} className="font-semibold text-fs-action underline">
                  {pending} item{pending > 1 ? "s" : ""} waiting
                </Link>
              )}
            </div>
          )}
        </header>
        <main id="main" className="min-w-0 flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
