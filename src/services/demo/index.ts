// Demo adapter: reads the static synthetic scenario. SIMULATED data only; never connects to a backend.
import { scenario } from "@/data/demo/scenario";
import type { ReadServices } from "@/services/types";

export const demoServices: ReadServices = {
  mode: "demo",
  alerts: {
    listPublished: async () => scenario.alerts.filter((a) => a.status !== "draft"),
    get: async (id) => scenario.alerts.find((a) => a.id === id && a.status !== "draft") ?? null,
  },
  shelters: {
    list: async (audience) => scenario.shelters.filter((s) => audience === "staff" || s.verification === "verified"),
  },
  requests: {
    listOwn: async (ownerId) => scenario.requests.filter((r) => r.ownerId === ownerId),
    listAll: async () => scenario.requests,
  },
  needs: {
    list: async ({ verifiedOnly }) => scenario.needs.filter((n) => !verifiedOnly || n.verification === "verified"),
  },
};
