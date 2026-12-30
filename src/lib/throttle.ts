import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

/** Counts attempts in the database, so the limit holds across all server instances. */
export async function allowed(action: string, max: number, seconds: number, subject?: string) {
  const who = subject ?? (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const key = `${action}:${createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "").update(who.toLowerCase()).digest("base64url")}`;
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "throttle" ("key", "count", "resetAt")
    VALUES (${key}, 1, (now() AT TIME ZONE 'utc') + make_interval(secs => ${seconds}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "throttle"."resetAt" < (now() AT TIME ZONE 'utc') THEN 1 ELSE "throttle"."count" + 1 END,
      "resetAt" = CASE WHEN "throttle"."resetAt" < (now() AT TIME ZONE 'utc') THEN EXCLUDED."resetAt" ELSE "throttle"."resetAt" END
    RETURNING "count"`;
  return row.count <= max;
}

export const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";
