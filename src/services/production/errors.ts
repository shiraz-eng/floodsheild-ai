import "server-only";
import { AppError } from "@/lib/errors";

// Maps database errors to safe AppErrors. Only messages raised deliberately by our SQL functions are passed through (allow-list);
// anything else becomes a generic error so internals (SQL, constraint names, table names) never reach the user.
const SAFE_MESSAGES: [RegExp, "VALIDATION" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" | "INVALID_TRANSITION", string][] = [
  [/not authorized/i, "FORBIDDEN", "You do not have permission to do that."],
  [/invalid status transition/i, "INVALID_TRANSITION", "That change is not allowed from the current status."],
  [/only drafts can be published/i, "INVALID_TRANSITION", "Only draft alerts can be published."],
  [/only verified requests can be assigned/i, "INVALID_TRANSITION", "Only verified requests can be assigned."],
  [/not available/i, "NOT_FOUND", "That item is not available."],
  [/a reason is required|clarification request is required/i, "VALIDATION", "Please enter a short reason (at least 5 characters)."],
  [/instructions are required/i, "VALIDATION", "Please enter instructions (at least 10 characters)."],
  [/insufficient availability/i, "CONFLICT", "Not enough of this resource is available."],
  [/exceeds the remaining requirement/i, "CONFLICT", "That quantity is more than the remaining requirement."],
  [/unit does not match/i, "VALIDATION", "The unit does not match the need."],
  [/quantity must be positive/i, "VALIDATION", "Enter a quantity greater than zero."],
];

export function mapDbError(error: { code?: string; message?: string } | null | undefined): AppError {
  const msg = error?.message ?? "";
  for (const [re, code, text] of SAFE_MESSAGES) if (re.test(msg)) return new AppError(code, text);
  switch (error?.code) {
    case "42501":
      return new AppError("FORBIDDEN", "You do not have permission to do that.");
    case "23505":
      return new AppError("CONFLICT", "That record already exists.");
    case "23514":
    case "23502":
    case "22P02":
    case "22023":
      return new AppError("VALIDATION", "Some of the information is not valid. Please check and try again.");
    case "PGRST116":
      return new AppError("NOT_FOUND", "That item is not available.");
    default:
      return new AppError("UNAVAILABLE", "The service is temporarily unavailable. Please try again.");
  }
}

/** Throws a mapped AppError when a Supabase response carries an error; otherwise returns the data. */
export function unwrap<T>(res: { data: T | null; error: { code?: string; message?: string } | null }): T {
  if (res.error) throw mapDbError(res.error);
  return res.data as T;
}
