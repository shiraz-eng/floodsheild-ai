import { PortalLayout } from "@/components/layouts/portal-layout";

export default function DonorLayout({ children }: LayoutProps<"/donor">) {
  return <PortalLayout portal="donor">{children}</PortalLayout>;
}
