import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export async function GET() {
  const admin = await requireAdmin();
  const subscribers = await db.subscriber.findMany({ orderBy: { createdAt: "asc" } });
  await audit(admin, "Downloaded the newsletter list", `${subscribers.length} addresses`);
  // A leading apostrophe stops a spreadsheet from running an address as a formula.
  const cell = (value: string) => `"${value.replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const lines = ["email,joined", ...subscribers.map(({ email, createdAt }) => `${cell(email)},${createdAt.toISOString()}`)];
  return new Response(lines.join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="newsletter.csv"', "Cache-Control": "no-store" } });
}
