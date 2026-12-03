import { isDemoMode } from "@/lib/config/env";
import { demoServices } from "@/services/demo";
import { productionServices } from "@/services/production";
import type { ReadServices } from "@/services/types";

/** Demo adapter only when NEXT_PUBLIC_DEMO_MODE === "true"; otherwise the (not yet implemented) production adapter. */
export function getServices(): ReadServices {
  return isDemoMode() ? demoServices : productionServices;
}

export type { ReadServices } from "@/services/types";
