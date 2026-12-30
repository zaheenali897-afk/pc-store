"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { canSell, getCart, MAX_QUANTITY, openCart } from "@/lib/cart";
import { db } from "@/lib/db";
import type { FormState } from "@/lib/form";
import { couponProblem } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { allowed, TOO_MANY } from "@/lib/throttle";

const itemSchema = z.object({ variantId: z.uuid(), quantity: z.coerce.number().int().min(1).max(MAX_QUANTITY) });

export async function addToCart(_: FormState, data: FormData): Promise<FormState> {
  const input = itemSchema.safeParse(Object.fromEntries(data));
  if (!input.success) return { error: `Choose an option and an amount from 1 to ${MAX_QUANTITY}.` };
  const { variantId, quantity } = input.data;
  const [variant, settings] = await Promise.all([db.variant.findUnique({ where: { id: variantId }, include: { product: true } }), getSettings()]);
  if (!variant || !canSell(variant.product, settings)) return { error: "This product is no longer sold." };

  const cart = await openCart();
  const key = { cartId_variantId: { cartId: cart.id, variantId } };
  const wanted = quantity + ((await db.cartItem.findUnique({ where: key }))?.quantity ?? 0);
  if (wanted > variant.stock) return { error: variant.stock === 0 ? "This option is out of stock." : `We have ${variant.stock}, and your cart would hold ${wanted}.` };
  if (wanted > MAX_QUANTITY) return { error: `You can order up to ${MAX_QUANTITY} of one item.` };
  await db.cartItem.upsert({ where: key, create: { ...key.cartId_variantId, quantity: wanted }, update: { quantity: wanted } });

  if (data.get("next") === "checkout") redirect("/checkout");
  refresh();
  return { message: "Added to your cart." };
}

export async function updateCartItem(_: FormState, data: FormData): Promise<FormState> {
  const cart = await getCart();
  const input = itemSchema.safeParse(Object.fromEntries(data));
  if (!cart || !input.success) return { error: `Enter an amount from 1 to ${MAX_QUANTITY}.` };
  await db.cartItem.updateMany({ where: { cartId: cart.id, variantId: input.data.variantId }, data: { quantity: input.data.quantity } });
  refresh();
  return {};
}

export async function removeCartItem(data: FormData) {
  const cart = await getCart();
  const variantId = z.uuid().safeParse(data.get("variantId"));
  if (cart && variantId.success) await db.cartItem.deleteMany({ where: { cartId: cart.id, variantId: variantId.data } });
  refresh();
}

export async function applyCoupon(_: FormState, data: FormData): Promise<FormState> {
  const cart = await getCart();
  const code = z.string().trim().toUpperCase().min(1).max(40).safeParse(data.get("code"));
  if (!cart || !code.success) return { error: "Enter a code." };
  if (!(await allowed("coupon", 15, 600))) return { error: TOO_MANY };
  const coupon = await db.coupon.findUnique({ where: { code: code.data } });
  const problem = couponProblem(coupon, cart.items.reduce((sum, item) => sum + item.variant.price * item.quantity, 0), new Date());
  if (problem) return { error: problem };
  await db.cart.update({ where: { id: cart.id }, data: { couponCode: code.data } });
  refresh();
  return { message: "Code added." };
}

export async function removeCoupon() {
  const cart = await getCart();
  if (cart) await db.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
  refresh();
}
