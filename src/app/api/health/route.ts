import { connection } from "next/server";
import { db } from "@/lib/db";

/** Says whether the site can reach its database. Gives no details to the public. */
export async function GET() {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ ok: true }, { headers });
  } catch (error) {
    console.error("Health check failed", error instanceof Error ? error.name : "unknown error");
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
