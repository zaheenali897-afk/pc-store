"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form";
import { addressSchema } from "@/lib/orders";
import { requireUser } from "@/lib/session";

const uuid = z.uuid();

export async function saveAddress(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const input = addressSchema.safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  if ((await db.address.count({ where: { userId: user.id } })) >= 10) return { error: "You can save up to 10 addresses." };
  const isDefault = data.get("isDefault") === "on";
  await db.$transaction([
    ...(isDefault ? [db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } })] : []),
    db.address.create({ data: { ...input.data, isDefault, userId: user.id } }),
  ]);
  refresh();
  return { message: "Address saved." };
}

export async function deleteAddress(data: FormData) {
  const user = await requireUser();
  await db.address.deleteMany({ where: { id: uuid.parse(data.get("id")), userId: user.id } });
  refresh();
}

export async function toggleWishlist(data: FormData) {
  const user = await requireUser();
  const productId = uuid.parse(data.get("productId"));
  const removed = await db.wishlistItem.deleteMany({ where: { userId: user.id, productId } });
  if (removed.count === 0) await db.wishlistItem.createMany({ data: { userId: user.id, productId }, skipDuplicates: true });
  refresh();
}

const reviewSchema = z.object({ productId: uuid, rating: z.coerce.number().int().min(1).max(5), title: z.string().trim().min(1).max(100), body: z.string().trim().min(10, "Write at least 10 characters").max(3000) });

export async function submitReview(_: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const input = reviewSchema.safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  const delivered = await db.order.count({ where: { userId: user.id, status: "DELIVERED", items: { some: { productId: input.data.productId } } } });
  if (!delivered) return { error: "You can review a product after it has been delivered." };
  const created = await db.review.createMany({ data: { ...input.data, userId: user.id, authorName: user.name.split(" ")[0] }, skipDuplicates: true });
  if (created.count === 0) return { error: "You have already reviewed this product." };
  refresh();
  return { message: "Thanks. Your review will appear once it has been checked." };
}
