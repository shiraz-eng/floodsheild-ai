import type { Role } from "@/lib/roles";

/** The four portals. Route segments match these ids (e.g. `/citizen`). */
export const PORTALS = ["citizen", "government", "rescue", "donor"] as const;
export type Portal = (typeof PORTALS)[number];

export const PORTAL_INFO: Record<Portal, { label: string; role: Role; implemented: boolean }> = {
  citizen: { label: "Citizen Portal", role: "citizen", implemented: true },
  government: { label: "Government Portal", role: "government", implemented: true },
  rescue: { label: "Rescue/NGO Portal", role: "rescue_ngo", implemented: false },
  donor: { label: "Donor Portal", role: "donor", implemented: false },
};

export const isPortal = (v: string): v is Portal => (PORTALS as readonly string[]).includes(v);

/** `portalPath("citizen", "/alerts")` -> `/citizen/alerts`. Use for new code; existing pages use literal paths from nav-config. */
export const portalPath = (portal: Portal, sub = "") => `/${portal}${sub}`;
