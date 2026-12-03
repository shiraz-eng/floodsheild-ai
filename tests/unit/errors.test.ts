import { describe, expect, it } from "vitest";
import { AppError, toErrorResponse } from "@/lib/errors";

describe("AppError / toErrorResponse (docs/API_CONTRACTS.md envelope)", () => {
  it.each([
    ["VALIDATION", 400],
    ["UNAUTHENTICATED", 401],
    ["FORBIDDEN", 403],
    ["NOT_FOUND", 404],
    ["CONFLICT", 409],
    ["INVALID_TRANSITION", 422],
    ["RATE_LIMITED", 429],
    ["NOT_IMPLEMENTED", 501],
    ["UNAVAILABLE", 503],
    ["INTERNAL", 500],
  ] as const)("%s maps to HTTP %i", (code, status) => {
    const { status: s, body } = toErrorResponse(new AppError(code, "msg"), "req-1");
    expect(s).toBe(status);
    expect(body.error).toMatchObject({ code, message: "msg", requestId: "req-1" });
  });
  it("includes validation details when provided", () => {
    const { body } = toErrorResponse(new AppError("VALIDATION", "Bad input", [{ path: "location", message: "too short" }]));
    expect(body.error.details).toEqual([{ path: "location", message: "too short" }]);
  });
  it("never leaks internals for unknown errors", () => {
    const { status, body } = toErrorResponse(new Error("select * from help_requests -- password=hunter2\n at db.ts:10"), "req-2");
    expect(status).toBe(500);
    expect(body.error.code).toBe("INTERNAL");
    expect(JSON.stringify(body)).not.toMatch(/select|password|db\.ts|hunter2/i);
  });
});
