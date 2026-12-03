import { z } from "zod";

// Input validation for authentication forms. Applied on the server (actions) and reused by the client forms for early feedback.
// Passwords: length is the main control (NIST-style); no composition rules. Supabase Auth enforces its own minimum as well.
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 72; // bcrypt input limit used by Supabase Auth

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(254)
  .pipe(z.email("Enter a valid email address."));
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`);
const displayName = z.string().trim().min(2, "Enter your name (at least 2 characters).").max(80, "Use at most 80 characters.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(PASSWORD_MAX),
});

export const registerSchema = z
  .object({
    displayName,
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
    // Public registration can only select between the two restricted public roles. Staff roles use access requests.
    accountType: z.enum(["citizen", "donor"], { error: "Choose citizen or donor." }),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match." })
  .refine((v) => v.password.toLowerCase() !== v.email, {
    path: ["password"],
    message: "Choose a password that is not your email address.",
  });

export const forgotSchema = z.object({ email: emailSchema });

export const resetSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match." });

export const accessRequestSchema = z.object({
  organizationId: z.string().uuid("Choose an organization."),
  requestedRole: z.enum(["government", "rescue_ngo"], { error: "Choose the access you need." }),
  justification: z.string().trim().min(10, "Explain your role in at least 10 characters.").max(1000, "Use at most 1000 characters."),
});

export const decisionSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(500).optional(),
});

export const profileSchema = z.object({ displayName });

export type FormState = { error?: string; message?: string; fieldErrors?: Record<string, string> } | undefined;

/** zod issues -> `{ field: firstMessage }` */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of error.issues) {
    const k = String(i.path[0] ?? "form");
    if (!(k in out)) out[k] = i.message;
  }
  return out;
}
