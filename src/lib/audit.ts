import "server-only";
import { db } from "@/lib/db";

export async function audit(actor: { id: string; name: string }, action: string, target: string) {
  await db.auditLog.create({ data: { actorId: actor.id, actorName: actor.name, action, target: target.slice(0, 200) } });
}
