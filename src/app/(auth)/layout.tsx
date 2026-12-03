import type { ReactNode } from "react";
import { PublicHeader } from "@/components/landing/public-header";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-sky-50 via-white to-white">
      <PublicHeader />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-10">{children}</main>
    </div>
  );
}
