import type { ApiErrorBody, ApiErrorCode } from "@/types/api";

const STATUS: Record<ApiErrorCode, number> = {
  VALIDATION: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INVALID_TRANSITION: 422,
  RATE_LIMITED: 429,
  NOT_IMPLEMENTED: 501,
  UNAVAILABLE: 503,
  INTERNAL: 500,
};

/** Application error with a stable code and a safe, user-presentable message (no internals, SQL or stack traces). */
export class AppError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly details?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = "AppError";
  }
  get status() {
    return STATUS[this.code];
  }
}

export const requestId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()));

/** Converts anything thrown into the standard error envelope of docs/API_CONTRACTS.md. Unknown errors become INTERNAL with a generic message. */
export function toErrorResponse(err: unknown, id = requestId()): { body: { error: ApiErrorBody }; status: number } {
  if (err instanceof AppError) {
    return { status: err.status, body: { error: { code: err.code, message: err.message, details: err.details, requestId: id } } };
  }
  return { status: 500, body: { error: { code: "INTERNAL", message: "Something went wrong. Please try again.", requestId: id } } };
}
