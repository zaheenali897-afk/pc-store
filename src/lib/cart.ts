import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import { couponProblem, orderTotals } from "@/lib/pricing";
import { getUser } from "@/lib/session";
import { getSettings, type Settings } from "@/lib/settings";

const COOKIE = "cart";
export const MAX_QUANTITY = 20;

const cartInclude = {
  items: {
    orderBy: { addedAt: "asc" },
    include: {
      variant: {
        include: {
          images: { orderBy: { position: "asc" }, take: 1, include: { media: true } },
          product: { include: { images: { orderBy: { position: "asc" }, take: 1, include: { media: true } } } },
        },
      },
    },
  },
} as const;

async function cookieCartId() {
  const value = z.uuid().safeParse((await cookies()).get(COOKIE)?.value);
  return value.success ? value.data : null;
}

/** A signed-in customer's cart, or the visitor's own. Another customer's cart never matches. */
export const getCart = cache(async () => {
  const [user, id] = [await getUser(), await cookieCartId()];
  if (user) return db.cart.findUnique({ where: { userId: user.id }, include: cartInclude });
  return id ? db.cart.findFirst({ where: { id, userId: null }, include: cartInclude }) : null;
});
export type Cart = NonNullable<Awaited<ReturnType<typeof getCart>>>;

/** Finds or creates the cart. Only for server actions, because it can set the cookie. */
export async function openCart() {
  const user = await getUser();
  if (user) return db.cart.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
  const id = await cookieCartId();
  const found = id && (await db.cart.findFirst({ where: { id, userId: null } }));
  if (found) return found;
  const cart = await db.cart.create({ data: {} });
  (await cookies()).set(COOKIE, cart.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 60, path: "/" });
  return cart;
}

/** After login, moves the visitor's items into the customer's cart. */
export async function adoptCart(userId: string) {
  const id = await cookieCartId();
  (await cookies()).delete(COOKIE);
  const guest = id && (await db.cart.findFirst({ where: { id, userId: null }, include: { items: true } }));
  if (!guest) return;
  const cart = await db.cart.upsert({ where: { userId }, create: { userId, couponCode: guest.couponCode }, update: {} });
  await db.$transaction([
    ...guest.items.map(({ variantId, quantity }) =>
      db.$executeRaw`INSERT INTO "cart_item" ("cartId", "variantId", "quantity") VALUES (${cart.id}::uuid, ${variantId}::uuid, ${quantity})
        ON CONFLICT ("cartId", "variantId") DO UPDATE SET "quantity" = LEAST(${MAX_QUANTITY}, "cart_item"."quantity" + EXCLUDED."quantity")`),
    db.cart.delete({ where: { id: guest.id } }),
  ]);
}

/** Demo products can be bought only while the store is in demo mode. */
export const canSell = (product: { active: boolean; isDemo: boolean }, settings: Settings) =>
  product.active && (!product.isDemo || settings.store.mode === "demo");

export async function priceCart(cart: Cart | null, shippingId?: string) {
  const settings = await getSettings();
  const lines = (cart?.items ?? []).map((item) => {
    const { variant } = item;
    const sellable = canSell(variant.product, settings);
    return {
      variantId: variant.id,
      slug: variant.product.slug,
      name: variant.product.name,
      variantName: variant.name,
      price: variant.price,
      quantity: item.quantity,
      image: (variant.images[0] ?? variant.product.images[0])?.media ?? null,
      problem: !sellable ? "No longer sold" : variant.stock === 0 ? "Out of stock" : variant.stock < item.quantity ? `Only ${variant.stock} left` : null,
      available: sellable ? Math.min(variant.stock, MAX_QUANTITY) : 0,
    };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const coupon = cart?.couponCode ? await db.coupon.findUnique({ where: { code: cart.couponCode } }) : null;
  const couponError = cart?.couponCode ? couponProblem(coupon, subtotal, new Date()) : null;
  const method = settings.shipping.methods.find((option) => option.id === shippingId) ?? settings.shipping.methods[0];
  const totals = orderTotals(lines, couponError ? null : coupon, lines.length ? method : null, settings.tax);
  return { lines, totals, couponCode: cart?.couponCode ?? null, couponError, method, settings, ready: lines.length > 0 && lines.every((line) => !line.problem) };
}
