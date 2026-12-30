"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/form";
import { allowed, TOO_MANY } from "@/lib/throttle";

export async function subscribe(_: FormState, data: FormData): Promise<FormState> {
  const email = z.email().max(200).safeParse(data.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  if (!(await allowed("newsletter", 5, 3600))) return { error: TOO_MANY };
  await db.subscriber.createMany({ data: { email: email.data.toLowerCase() }, skipDuplicates: true });
  return { message: "You’re on the list." };
}
