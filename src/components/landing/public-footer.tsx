import Image from "next/image";
import Link from "next/link";

/** Public site footer shared by the landing page and the research pages. */
export function PublicFooter() {
  return (
    <footer className="border-t border-fs-border bg-fs-navy text-sm text-white">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Image src="/brand/floodshield-mark.svg" alt="" width={24} height={24} /> FloodShield AI prototype
        </span>
        <span className="text-white/80">Simulated scenario data. Not an official warning source.</span>
        <span className="flex gap-4">
          <Link href="/research" className="underline-offset-4 hover:underline">
            Research
          </Link>
          <Link href="/login" className="underline-offset-4 hover:underline">
            Sign In
          </Link>
          <Link href="/register" className="underline-offset-4 hover:underline">
            Get Started
          </Link>
        </span>
      </div>
    </footer>
  );
}
