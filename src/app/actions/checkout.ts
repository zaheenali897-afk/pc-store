"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCart } from "@/lib/cart";
import { db } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form";
import { checkoutSchema, OrderProblem, orderUrl, placeOrder } from "@/lib/orders";
import { getUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { createPaymentPage } from "@/lib/stripe";
import { allowed, TOO_MANY } from "@/lib/throttle";

export async function checkout(_: FormState, data: FormData): Promise<FormState> {
  const input = checkoutSchema.safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  if (!(await allowed("checkout", 20, 600))) return { error: TOO_MANY };

  const [user, cart, settings] = await Promise.all([getUser(), getCart(), getSettings()]);
  let destination: string;
  try {
    // A second press of the button finds the cart empty but the order already saved.
    const order = cart
      ? await placeOrder(input.data, cart.id, user?.id ?? null, settings)
      : await db.order.findUnique({ where: { checkoutKey: input.data.checkoutKey } });
    if (!order) return { error: "Your cart is empty." };
    destination = orderUrl(order);
    if (order.paymentMethod === "ONLINE" && order.status === "PENDING") destination = await openPayment(order);
  } catch (error) {
    if (error instanceof OrderProblem) return { error: error.message };
    throw error;
  }
  updateTag("catalog");
  redirect(destination);
}

async function openPayment(order: Parameters<typeof orderUrl>[0] & Omit<Parameters<typeof createPaymentPage>[0], "expiresAt"> & { expiresAt: Date | null }) {
  if (!order.expiresAt) return orderUrl(order);
  try {
    return (await createPaymentPage({ ...order, expiresAt: order.expiresAt }, orderUrl(order))).url;
  } catch (error) {
    console.error("Payment page was not opened:", error instanceof Error ? error.message : "unknown error");
    return orderUrl(order);
  }
}

/** Opens the same payment page again for an order that is still waiting. */
export async function payAgain(data: FormData) {
  const input = z.object({ number: z.coerce.number().int(), key: z.string().max(60) }).parse(Object.fromEntries(data));
  const order = await db.order.findFirst({ where: { number: input.number, accessKey: input.key, status: "PENDING", paymentMethod: "ONLINE", expiresAt: { gt: new Date() } } });
  if (order) redirect(await openPayment(order));
}

/** Guests find an order with its number and email address. */
export async function trackOrder(_: FormState, data: FormData): Promise<FormState> {
  const input = z.object({ number: z.coerce.number().int().positive().max(2_000_000_000), email: z.email().max(200) }).safeParse(Object.fromEntries(data));
  if (!input.success) return { error: "Enter your order number and email address." };
  if (!(await allowed("track", 10, 600))) return { error: TOO_MANY };
  const order = await db.order.findFirst({ where: { number: input.data.number, email: input.data.email.toLowerCase() } });
  if (!order) return { error: "No order matches this number and email address." };
  redirect(orderUrl(order));
}
