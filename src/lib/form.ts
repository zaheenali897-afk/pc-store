import type { z } from "zod";

export type FormState = { error?: string; message?: string };

/** The first thing to fix, in words a person can act on. */
export function firstError(error: z.ZodError) {
  const issue = error.issues[0];
  const field = issue.path.filter((part) => typeof part === "string").join(" ").replace(/([A-Z])/g, " $1").toLowerCase();
  return field ? `Check ${field}: ${issue.message}` : issue.message;
}
