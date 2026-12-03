import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/(auth)/actions";
import { Skeleton } from "@/components/feedback/states";
import { Logo } from "@/components/layouts/portal-shell";
import { Button } from "@/components/ui/core";
import { requireSignedIn } from "@/lib/auth/authorize";

// Account area: any signed-in user (including pending/suspended accounts) may reach it; it exposes only the user's own account.
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl p-6">
          <Skeleton className="h-8 w-64" />
        </div>
      }
    >
      <Frame>{children}</Frame>
    </Suspense>
  );
}

async function Frame({ children }: { children: ReactNode }) {
  const user = await requireSignedIn();
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-fs-sidebar px-4 py-3">
        <Link href="/" aria-label="FloodShield AI home">
          <Logo />
        </Link>
        <div className="flex items-center gap-3 text-sm text-fs-sidebar-text">
          <span className="hidden sm:inline">{user.displayName}</span>
          <form action={signOut}>
            <Button type="submit" variant="secondary" className="min-h-10">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
