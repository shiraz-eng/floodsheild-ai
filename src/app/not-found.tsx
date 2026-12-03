import Link from "next/link";
import { PublicFooter } from "@/components/landing/public-footer";
import { PublicHeader } from "@/components/landing/public-header";

/** Public not-found page (portal routes keep their own in `(portals)/not-found.tsx`). */
export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-fs-navy">Page not found</h1>
        <p className="mt-3 text-base text-fs-text">That page does not exist, or it has moved.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-fs-md bg-fs-action px-5 text-sm font-semibold text-white hover:bg-fs-action-hover"
          >
            Back to home
          </Link>
          <Link
            href="/research"
            className="inline-flex min-h-11 items-center rounded-fs-md border border-fs-action px-5 text-sm font-semibold text-fs-action hover:bg-fs-info-bg"
          >
            Research notes
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
