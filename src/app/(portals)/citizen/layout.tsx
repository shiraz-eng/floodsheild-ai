import { PortalLayout } from "@/components/layouts/portal-layout";

export default function CitizenLayout({ children }: LayoutProps<"/citizen">) {
  return <PortalLayout portal="citizen">{children}</PortalLayout>;
}
