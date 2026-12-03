import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";

export const metadata = { title: "Check your email" };

// Informational only: the confirmation itself happens in the email link, handled by /auth/callback.
export default function VerifyEmailPage() {
  return (
    <AuthCard title="Check your email" subtitle="We sent a confirmation link to the address you registered.">
      <ul className="list-disc space-y-1 pl-5 text-sm">
        <li>Open the link on this device to finish creating your account.</li>
        <li>The link works once and expires. If it fails, register again or reset your password.</li>
        <li>Check your spam folder. We cannot confirm delivery from this page.</li>
      </ul>
      <p className="mt-4 text-sm">
        <Link href="/login" className="font-medium text-fs-action underline">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
