import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { Banner, Skeleton } from "@/components/feedback/states";
import { LoginForm } from "@/features/auth/forms";
import { safeNext } from "@/lib/auth/redirects";

export const metadata = { title: "Sign in" };

const NOTICES: Record<string, { tone: "info" | "warning"; text: string }> = {
  signedout: { tone: "info", text: "You have been signed out." },
  link: { tone: "warning", text: "That link is invalid or has expired. Request a new one." },
  unavailable: { tone: "warning", text: "Sign-in is not available right now." },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<Skeleton className="h-72 w-full" />}>
      <Inner searchParams={searchParams} />
    </Suspense>
  );
}

async function Inner({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = safeNext(one(sp.next), "") || undefined;
  const key = one(sp.signedout) ? "signedout" : (one(sp.error) ?? "");
  const notice = NOTICES[key];
  return (
    <AuthCard
      title="Sign in"
      subtitle="Use the email and password for your FloodShield account."
      footer="All data in this project is simulated. Do not use real personal information."
    >
      {notice && (
        <div className="mb-4">
          <Banner tone={notice.tone} live title={notice.text} />
        </div>
      )}
      <LoginForm next={next} />
    </AuthCard>
  );
}
