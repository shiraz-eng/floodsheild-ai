import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { safeNext } from "@/lib/auth/redirects";

export const metadata = { title: "Session expired" };

export default function SessionExpiredPage({ searchParams }: PageProps<"/session-expired">) {
  return (
    <Suspense fallback={null}>
      <Inner searchParams={searchParams} />
    </Suspense>
  );
}

async function Inner({ searchParams }: { searchParams: PageProps<"/session-expired">["searchParams"] }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next = safeNext(raw, "");
  return (
    <AuthCard title="Your session has expired" subtitle="For your security you were signed out. Sign in again to continue.">
      <Link
        href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
        className="inline-flex min-h-11 items-center rounded-fs-md bg-fs-action px-4 text-sm font-semibold text-white"
      >
        Sign in again
      </Link>
    </AuthCard>
  );
}
