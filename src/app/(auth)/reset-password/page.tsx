import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { Skeleton } from "@/components/feedback/states";
import { ResetForm } from "@/features/auth/forms";
import { getSession } from "@/lib/auth/session";

export const metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Inner />
    </Suspense>
  );
}

async function Inner() {
  // The recovery link signs the user in with a short-lived session (via /auth/callback). Without it there is nothing to reset.
  const s = await getSession();
  if (!s.user) {
    return (
      <AuthCard title="Link expired" subtitle="This password reset link is invalid, expired, or was already used.">
        <Link href="/forgot-password" className="font-medium text-fs-action underline">
          Request a new link
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password" subtitle="After saving, you will stay signed in on this device.">
      <ResetForm />
    </AuthCard>
  );
}
