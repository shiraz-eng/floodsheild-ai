// Shared API conventions (docs/API_CONTRACTS.md).
export type ApiErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INVALID_TRANSITION"
  | "RATE_LIMITED"
  | "NOT_IMPLEMENTED"
  | "UNAVAILABLE"
  | "INTERNAL";

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  details?: { path: string; message: string }[];
  requestId: string;
}

/** Cursor pagination: `?limit=25&cursor=<opaque>` (max 100). */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
  /** Server time the list was read; UIs show it as data freshness (TS-2/TS-6). */
  asOf: string;
}

export interface HealthResponse {
  ok: true;
  simulated: true;
  mode: "demo" | "production";
}
