import "server-only";
import { z } from "zod";

// Server-only secrets. Importing this module from a Client Component fails the build (server-only).
const schema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20).optional(),
  GEMINI_API_KEY: z.string().min(10).optional(),
  AI_PROVIDER: z.enum(["gemini", "rules"]).default("rules"),
});

export type ServerEnv = z.infer<typeof schema>;

/** Validated lazily so builds and demo mode work without secrets. Never log the returned values. */
export function serverEnv(): ServerEnv {
  const parsed = schema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || undefined,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || undefined,
    AI_PROVIDER: process.env.AI_PROVIDER || undefined,
  });
  if (!parsed.success) {
    // Report variable names only, never values.
    throw new Error(`Invalid server environment: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}`);
  }
  return parsed.data;
}
