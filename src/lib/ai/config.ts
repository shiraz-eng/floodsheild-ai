import "server-only";
import { z } from "zod";

// Planner runtime configuration (server-only). Names only are documented; values live in .env.local. No model default in code.
const schema = z.object({
  AI_PROVIDER: z.enum(["gemini", "rules", "mock"]).default("rules"),
  GEMINI_API_KEY: z.string().min(10).optional(),
  GEMINI_MODEL: z.string().min(2).max(100).optional(),
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(12000),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(256).max(4096).default(1500),
  AI_USER_LIMIT_PER_MIN: z.coerce.number().int().min(1).max(60).default(5),
  AI_USER_DAILY_LIMIT: z.coerce.number().int().min(1).max(1000).default(30),
  AI_DAILY_LIMIT: z.coerce.number().int().min(1).max(100000).default(200),
});
export type AiConfig = z.infer<typeof schema>;

export function aiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig {
  const parsed = schema.safeParse({
    AI_PROVIDER: env.AI_PROVIDER || undefined,
    GEMINI_API_KEY: env.GEMINI_API_KEY || undefined,
    GEMINI_MODEL: env.GEMINI_MODEL || undefined,
    AI_TIMEOUT_MS: env.AI_TIMEOUT_MS || undefined,
    AI_MAX_OUTPUT_TOKENS: env.AI_MAX_OUTPUT_TOKENS || undefined,
    AI_USER_LIMIT_PER_MIN: env.AI_USER_LIMIT_PER_MIN || undefined,
    AI_USER_DAILY_LIMIT: env.AI_USER_DAILY_LIMIT || undefined,
    AI_DAILY_LIMIT: env.AI_DAILY_LIMIT || undefined,
  });
  if (!parsed.success) return schema.parse({}); // invalid values fall back to safe defaults (rules only); never throw or echo values
  return parsed.data;
}
