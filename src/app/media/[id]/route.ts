import { z } from "zod";
import { db } from "@/lib/db";

/** Replacing a file gives it a new id, so every address can be cached for good. */
export async function GET(_: Request, { params }: RouteContext<"/media/[id]">) {
  const id = z.uuid().safeParse((await params).id);
  const file = id.success && (await db.mediaFile.findUnique({ where: { mediaId: id.data } }));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.data, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'" },
  });
}
