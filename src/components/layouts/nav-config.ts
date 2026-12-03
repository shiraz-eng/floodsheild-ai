import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Boxes,
  Building2,
  ClipboardCheck,
  ClipboardList,
  CloudOff,
  FileWarning,
  HandHeart,
  Home,
  LifeBuoy,
  Map,
  Bell,
  Package,
  ScrollText,
  Settings,
  ShieldCheck,
  Siren,
  Sparkles,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  group?: string;
}
const C = "/citizen";
const G = "/government";

export const CITIZEN_NAV: NavItem[] = [
  { href: C, label: "Dashboard", icon: Home },
  { href: `${C}/alerts`, label: "Alerts", icon: AlertTriangle },
  { href: `${C}/map`, label: "Flood Map", icon: Map },
  { href: `${C}/help`, label: "Request Help", icon: LifeBuoy },
  { href: `${C}/requests`, label: "My Requests", icon: ClipboardList },
  { href: `${C}/shelters`, label: "Shelters", icon: Building2 },
  { href: `${C}/guidance`, label: "Safety Guide", icon: BookOpen },
  { href: `${C}/planner`, label: "AI Planner", icon: Sparkles },
  { href: `${C}/damage`, label: "Report Damage", icon: FileWarning, group: "Recovery" },
  { href: `${C}/recovery`, label: "Recovery Assistance", icon: HandHeart, group: "Recovery" },
  { href: `${C}/offline`, label: "Offline Queue", icon: CloudOff, group: "Account" },
  { href: `${C}/notifications`, label: "Notifications", icon: Bell, group: "Account" },
  { href: `${C}/settings`, label: "Profile & Settings", icon: Settings, group: "Account" },
];

export const GOV_NAV: NavItem[] = [
  { href: G, label: "Command Center", icon: Siren },
  { href: `${G}/incidents`, label: "Incidents", icon: Activity },
  { href: `${G}/map`, label: "Flood Map", icon: Map },
  { href: `${G}/alerts`, label: "Official Alerts", icon: AlertTriangle },
  { href: `${G}/reports`, label: "Reports", icon: ClipboardCheck },
  { href: `${G}/rescue`, label: "Rescue Coordination", icon: LifeBuoy, group: "Operations" },
  { href: `${G}/resources`, label: "Resources", icon: Boxes, group: "Operations" },
  { href: `${G}/shelters`, label: "Shelters", icon: Building2, group: "Operations" },
  { href: `${G}/ngos`, label: "NGO Coordination", icon: Users, group: "Operations" },
  { href: `${G}/relief`, label: "Relief Distribution", icon: Package, group: "Recovery" },
  { href: `${G}/recovery`, label: "Recovery", icon: Wrench, group: "Recovery" },
  { href: `${G}/planner`, label: "AI Planner", icon: Sparkles, group: "Insight" },
  { href: `${G}/analytics`, label: "Analytics", icon: BarChart3, group: "Insight" },
  { href: `${G}/audit`, label: "Audit Logs", icon: ScrollText, group: "Insight" },
  { href: `${G}/approvals`, label: "Access Approvals", icon: ShieldCheck, group: "Account" },
  { href: `${G}/notifications`, label: "Notifications", icon: Bell, group: "Account" },
  { href: `${G}/settings`, label: "Profile & Settings", icon: Settings, group: "Account" },
];

// Rescue/NGO and Donor portals are deferred; their shell exists so routing and layouts are ready (Phase 6+).
export const RESCUE_NAV: NavItem[] = [
  { href: "/rescue", label: "Assignments", icon: LifeBuoy },
  { href: "/rescue/map", label: "Operations Map", icon: Map },
  { href: "/rescue/shelters", label: "Shelters", icon: Building2 },
  { href: "/rescue/resources", label: "Resources", icon: Boxes },
  { href: "/rescue/distribution", label: "Distribution", icon: Package },
  { href: "/rescue/planner", label: "AI Planner", icon: Sparkles },
  { href: "/rescue/notifications", label: "Notifications", icon: Bell },
];
export const DONOR_NAV: NavItem[] = [
  { href: "/donor", label: "Needs & pledges", icon: HandHeart },
  { href: "/donor/map", label: "Impact Map", icon: Map },
  { href: "/donor/planner", label: "AI Planner", icon: Sparkles },
  { href: "/donor/notifications", label: "Notifications", icon: Bell },
];

export const SHIELD = ShieldCheck;
