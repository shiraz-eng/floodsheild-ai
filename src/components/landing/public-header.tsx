import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/#features", label: "Features" },
  { href: "/#portals", label: "Portals" },
  { href: "/research", label: "Research" },
  { href: "/#technology", label: "Technology" },
  { href: "/#about", label: "About" },
] as const;

/** Public site header shared by the landing page and the authentication pages. Navigation only; it grants no access. */
export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-fs-border bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="FloodShield AI home" className="flex shrink-0 items-center gap-2.5">
          <Image src="/brand/floodshield-mark.svg" alt="" width={36} height={36} priority />
          <span className="hidden text-lg font-semibold tracking-tight whitespace-nowrap text-fs-navy min-[430px]:inline">
            FloodShield <span className="font-bold text-fs-action">AI</span>
          </span>
        </Link>
        <nav aria-label="Site" className="hidden items-center gap-7 text-sm font-medium text-fs-text lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-fs-action">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-fs-md border border-fs-action px-4 text-sm font-semibold whitespace-nowrap text-fs-action hover:bg-fs-info-bg"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-fs-md bg-fs-action px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-fs-action-hover"
          >
            Get Started <ArrowRight aria-hidden className="hidden size-4 sm:inline" />
          </Link>
        </div>
      </div>
      <nav aria-label="Site sections" className="border-t border-fs-border lg:hidden">
        <ul className="mx-auto flex w-full max-w-6xl gap-5 overflow-x-auto px-4 py-2 text-sm font-medium">
          {NAV.map((n) => (
            <li key={n.href} className="shrink-0">
              <Link href={n.href} className="inline-flex min-h-9 items-center hover:text-fs-action">
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
