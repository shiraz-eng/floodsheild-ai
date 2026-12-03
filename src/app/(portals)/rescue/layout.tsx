import { PortalLayout } from "@/components/layouts/portal-layout";

export default function RescueLayout({ children }: LayoutProps<"/rescue">) {
  return <PortalLayout portal="rescue">{children}</PortalLayout>;
}
