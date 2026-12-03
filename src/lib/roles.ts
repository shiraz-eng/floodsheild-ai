export const ROLES = ["citizen", "government", "rescue_ngo", "donor"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_INFO: Record<Role, { label: string; path: string; modules: string[] }> = {
  citizen: {
    label: "Citizen",
    path: "citizen",
    modules: ["Warnings & guidance", "Verified shelters", "Request help", "Report damage", "Request status"],
  },
  government: {
    label: "Government / Public agency",
    path: "government",
    modules: ["Publish & verify alerts", "Verify reports & shelters", "Verify recovery needs", "Incident overview"],
  },
  rescue_ngo: {
    label: "Rescue team / NGO",
    path: "rescue",
    modules: ["Review help requests", "Shelter capacity", "Assignments", "Recovery needs assessment"],
  },
  donor: {
    label: "Donor",
    path: "donor",
    modules: ["Verified needs", "Pledges", "Distribution & recovery status"],
  },
};

export function isRole(v: string): v is Role {
  return (ROLES as readonly string[]).includes(v);
}
