import { z } from "zod";

/**
 * Validation for citizen help requests and damage reports. Shared by the form (client) and, later, the server action /
 * `/api/sync/*` handlers so both enforce the same rules (docs/API_CONTRACTS.md). Limits follow the contract conventions.
 */
export const HELP_CATEGORIES = ["Rescue assistance", "Medical support", "Shelter support", "Supplies (water, food)", "Other"] as const;
export const DAMAGE_CATEGORIES = ["Home damage", "Road or bridge damage", "Utilities (water, power)", "Wall or fence", "Other"] as const;

const base = {
  areaId: z.string().min(1, "Choose your area."),
  location: z.string().trim().min(3, "Enter a location of at least 3 characters (street, landmark or area).").max(200),
  description: z.string().trim().min(10, "Describe the situation in at least 10 characters.").max(2000),
};

export const helpRequestSchema = z.object({
  category: z.enum(HELP_CATEGORIES, { error: "Choose a category." }),
  ...base,
  people: z.coerce
    .number({ error: "Enter a whole number from 0 to 500." })
    .int("Enter a whole number from 0 to 500.")
    .min(0, "Enter a whole number from 0 to 500.")
    .max(500, "Enter a whole number from 0 to 500."),
});

export const damageReportSchema = z.object({
  category: z.enum(DAMAGE_CATEGORIES, { error: "Choose a category." }),
  ...base,
});

export type HelpRequestInput = z.infer<typeof helpRequestSchema>;
export type DamageReportInput = z.infer<typeof damageReportSchema>;

/** Flattens zod issues into `{ field: firstMessage }` for form display. */
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    if (!(k in out)) out[k] = i.message;
  }
  return out;
}
