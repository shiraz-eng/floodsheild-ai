import { PortalLayout } from "@/components/layouts/portal-layout";

export default function GovernmentLayout({ children }: LayoutProps<"/government">) {
  return <PortalLayout portal="government">{children}</PortalLayout>;
}
