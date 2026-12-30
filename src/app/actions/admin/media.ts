"use server";

import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form";
import { requireAdmin } from "@/lib/session";

const MAX_BYTES = 4 * 1024 * 1024;

export async function listMedia(query: string) {
  await requireAdmin();
  const contains = { contains: z.string().max(100).parse(query), mode: "insensitive" as const };
  return db.media.findMany({ where: { OR: [{ name: contains }, { folder: contains }, { alt: contains }] }, orderBy: { createdAt: "desc" }, take: 60, select: { id: true, name: true, alt: true } });
}

/** Rebuilds the picture from its pixels. Anything hidden in the file, and any file that is not a picture, is dropped. */
async function readPicture(file: unknown) {
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a picture." };
  if (file.size > MAX_BYTES) return { error: `${file.name} is larger than 4 MB. Make it smaller and try again.` };
  try {
    const source = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000 });
    const { format } = await source.metadata();
    if (!["jpeg", "png", "webp", "heif"].includes(format)) return { error: "Use a JPG, PNG, WebP or AVIF picture." };
    const { data, info } = await source.rotate().resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
    return { data: new Uint8Array(data), width: info.width, height: info.height, bytes: info.size };
  } catch {
    return { error: `${file.name} is not a picture we can read.` };
  }
}

export async function uploadMedia(form: FormData): Promise<{ id?: string; error?: string }> {
  const admin = await requireAdmin();
  const file = form.get("file");
  const picture = await readPicture(file);
  if ("error" in picture) return picture;
  const { data, ...size } = picture;
  const name = (file as File).name.replace(/\.[^.]+$/, "").slice(0, 120) || "Picture";
  const folder = z.string().trim().max(60).catch("").parse(form.get("folder"));
  const media = await db.media.create({ data: { ...size, name, folder, file: { create: { data } } } });
  await audit(admin, "Uploaded a picture", name);
  return { id: media.id };
}

const idSchema = z.uuid();

/** The new file gets a new id, and every place that used the old one follows. */
export async function replaceMedia(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = idSchema.parse(form.get("id"));
  const picture = await readPicture(form.get("file"));
  if ("error" in picture) return picture;
  const { data, ...size } = picture;
  const newId = randomUUID();
  await db.$transaction([
    db.mediaFile.update({ where: { mediaId: id }, data: { data } }),
    db.media.update({ where: { id }, data: { ...size, id: newId } }),
    db.orderItem.updateMany({ where: { mediaId: id }, data: { mediaId: newId } }),
    db.$executeRaw`UPDATE "setting" SET "value" = replace("value"::text, ${id}, ${newId})::jsonb WHERE "value"::text LIKE ${`%${id}%`}`,
    db.$executeRaw`UPDATE "post" SET "body" = replace("body", ${id}, ${newId}) WHERE "body" LIKE ${`%${id}%`}`,
  ]);
  await audit(admin, "Replaced a picture", newId);
  for (const tag of ["catalog", "settings", "blog"]) updateTag(tag);
  return { message: "Picture replaced everywhere." };
}

export async function updateMedia(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const input = z.object({ id: idSchema, name: z.string().trim().min(1).max(120), alt: z.string().trim().max(200), folder: z.string().trim().max(60) }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: firstError(input.error) };
  const { id, ...data } = input.data;
  await db.media.update({ where: { id }, data });
  await audit(admin, "Edited a picture", data.name);
  updateTag("catalog");
  updateTag("blog");
  return { message: "Saved." };
}

export async function deleteMedia(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = idSchema.parse(form.get("id"));
  const mentions = `%${id}%`;
  const [{ used }] = await db.$queryRaw<{ used: boolean }[]>`SELECT
    EXISTS (SELECT 1 FROM "product_image" WHERE "mediaId" = ${id}::uuid) OR EXISTS (SELECT 1 FROM "category" WHERE "imageId" = ${id}::uuid)
    OR EXISTS (SELECT 1 FROM "post" WHERE "coverId" = ${id}::uuid OR "body" LIKE ${mentions}) OR EXISTS (SELECT 1 FROM "order_item" WHERE "mediaId" = ${id}::uuid)
    OR EXISTS (SELECT 1 FROM "setting" WHERE "value"::text LIKE ${mentions}) AS "used"`;
  if (used) return { error: "This picture is in use, so it cannot be deleted. Replace it instead." };
  const media = await db.media.delete({ where: { id } });
  await audit(admin, "Deleted a picture", media.name);
  updateTag("settings");
  return { message: "Deleted." };
}
