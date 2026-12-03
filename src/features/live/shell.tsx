import { Suspense } from "react";
import { Banner, Skeleton } from "@/components/feedback/states";
import { isDemoMode } from "@/lib/config/env";

/** Picks the demo view (build flag) or the real server view inside Suspense (Cache Components: runtime data needs a boundary). */
export function Switch({ demo, children }: { demo: React.ReactNode; children: React.ReactNode }) {
  if (isDemoMode()) return demo;
  return <Suspense fallback={<Skeleton className="h-64 w-full" />}>{children}</Suspense>;
}
/** Text arrives via the URL, so anyone can craft a link: bound it and strip control characters (SEC-FE-02, content spoofing). */
export const safeBannerText = (s: string) =>
  s
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/g, "")
    .trim()
    .slice(0, 160);

export function ErrorBanner({ error }: { error: string | string[] | undefined }) {
  const text = typeof error === "string" ? safeBannerText(error) : "";
  return text ? (
    <Banner tone="critical" title="Not completed">
      {text}
    </Banner>
  ) : null;
}
