import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { aiConfig } from "@/lib/ai/config";
import { loadContext } from "@/lib/ai/context";
import { runPlanner, type AuditEntry } from "@/lib/ai/orchestrator";
import { selectProvider } from "@/lib/ai/provider";
import { plannerRequestSchema } from "@/lib/ai/schema";
import type { PlannerOutput } from "@/lib/ai/types";
import { logSecurityEvent } from "@/lib/audit";
import { hasPermission } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/session";
import { AppError, requestId, toErrorResponse } from "@/lib/errors";
import { allow } from "@/lib/security/rate-limit";

const cache = new Map<string, { at: number; output: PlannerOutput }>();
const MAX_BODY = 2048;
const HEADERS = { "Cache-Control": "private, no-store" };

// POST /api/planner: generates an ADVISORY plan on explicit request. Identity and role come from the server session only; the body may
// carry an optional incident id and nothing else. The planner has no write path: it reads authorized context and returns text.
export async function POST(request: NextRequest) {
  const id = requestId();
  try {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== request.headers.get("host"))
      throw new AppError("FORBIDDEN", "Cross-origin requests are not allowed.");
    const session = await getSession();
    if (!session.user) throw new AppError("UNAUTHENTICATED", "Please sign in to continue.");
    const u = session.user;
    if (u.access !== "granted" || !u.role || !hasPermission(u.role, "planner:run"))
      throw new AppError("FORBIDDEN", "Your account does not have access to the planner.");
    const user = { ...u, role: u.role };

    const text = await request.text();
    if (text.length > MAX_BODY) throw new AppError("VALIDATION", "Request is too large.");
    let body: unknown = {};
    if (text.trim()) {
      try {
        body = JSON.parse(text);
      } catch {
        throw new AppError("VALIDATION", "Invalid request.");
      }
    }
    const parsed = plannerRequestSchema.parse(body);

    const cfg = aiConfig();
    const { provider, reason } = selectProvider(cfg);
    const output = await runPlanner(
      {
        now: () => new Date(),
        loadContext: () => loadContext(user),
        provider,
        noProviderReason: reason,
        cfg: {
          timeoutMs: cfg.AI_TIMEOUT_MS,
          maxOutputTokens: cfg.AI_MAX_OUTPUT_TOKENS,
          userLimitPerMin: cfg.AI_USER_LIMIT_PER_MIN,
          dailyLimit: cfg.AI_DAILY_LIMIT,
          userDailyLimit: cfg.AI_USER_DAILY_LIMIT,
        },
        allow,
        cache,
        requestId: id,
        audit: async (e: AuditEntry) => {
          // Metadata only: no prompt, no model text, no record content.
          console.info(JSON.stringify({ evt: "planner.run", ...e }));
          await logSecurityEvent({
            actorId: e.actorId,
            action: `planner.run:${e.mode}${e.fallbackReason ? `:${e.fallbackReason}` : ""}`,
            entityType: "planner",
            entityId: e.incidentId,
            outcome: "success",
          });
        },
      },
      { id: u.id, role: u.role },
      parsed,
    );
    return NextResponse.json({ output, requestId: id }, { headers: HEADERS });
  } catch (e) {
    const err = e instanceof ZodError ? new AppError("VALIDATION", "Invalid request.") : e;
    const { body, status } = toErrorResponse(err, id);
    return NextResponse.json(body, { status, headers: HEADERS });
  }
}
