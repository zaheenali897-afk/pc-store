import "server-only";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { canSell, MAX_QUANTITY } from "@/lib/cart";
import { db } from "@/lib/db";
import { trySendMail } from "@/lib/mail";
import { formatMoney } from "@/lib/money";
import { nextStatuses, PAYMENT_METHODS, returnsStock, STATUS_LABEL, type OrderStatus } from "@/lib/order-rules";
import { couponProblem, orderTotals } from "@/lib/pricing";
import type { Settings } from "@/lib/settings";
import { siteUrl } from "@/lib/site";
import { onlinePaymentReady } from "@/lib/stripe";

type Tx = Prisma.TransactionClient;
type Actor = { id: string };
const line = (max: number) => z.string().trim().min(1, "Fill this in").max(max);

export const addressSchema = z.object({
  name: line(100),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{5,24}$/, "Enter a phone number"),
  line1: line(120),
  line2: z.string().trim().max(120).default(""),
  city: line(80),
  region: z.string().trim().max(80).default(""),
  postalCode: z.string().trim().max(16).default(""),
  country: z.string().regex(/^[A-Z]{2}$/, "Choose a country"),
});
export type ShipTo = z.infer<typeof addressSchema>;

export const checkoutSchema = addressSchema.extend({
  email: z.email("Enter a valid email address").max(200).transform((value) => value.toLowerCase()),
  shippingMethod: z.string(),
  paymentMethod: z.enum(PAYMENT_METHODS, "Choose how to pay"),
  checkoutKey: z.uuid(),
  expectedTotal: z.coerce.number().int(),
});

/** A problem the customer can fix. The message is shown to them. */
export class OrderProblem extends Error {}

const HOLD_MINUTES = 35;

export function paymentOptions(settings: Settings) {
  const { cod, bank, online } = settings.payments;
  return PAYMENT_METHODS.filter((method) => ({ COD: cod, BANK: bank, ONLINE: online && onlinePaymentReady() })[method]);
}

export const orderUrl = (order: { number: number; accessKey: string }) => `${siteUrl()}/orders/${order.number}?key=${order.accessKey}`;

async function takeStock(tx: Tx, items: { variantId: string; quantity: number }[], reason: string) {
  // The same order every time, so two buyers can never block each other.
  for (const { variantId, quantity } of [...items].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
    const taken = await tx.variant.updateMany({ where: { id: variantId, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
    if (taken.count === 0) {
      const variant = await tx.variant.findUnique({ where: { id: variantId }, include: { product: true } });
      throw new OrderProblem(variant ? `${variant.product.name} has ${variant.stock || "none"} left. Change your cart and try again.` : "An item in your cart is no longer sold.");
    }
    await tx.stockChange.create({ data: { variantId, change: -quantity, reason } });
  }
}

export async function placeOrder(input: z.infer<typeof checkoutSchema>, cartId: string, userId: string | null, settings: Settings) {
  await releaseExpired();
  const { email, shippingMethod, paymentMethod, checkoutKey, expectedTotal, ...shipTo } = input;
  const method = settings.shipping.methods.find((option) => option.id === shippingMethod);
  if (!method) throw new OrderProblem("Choose a delivery option.");
  if (!settings.shipping.countries.some(({ code }) => code === shipTo.country)) throw new OrderProblem("We do not deliver to this country yet.");
  if (!paymentOptions(settings).includes(paymentMethod)) throw new OrderProblem("Choose how to pay.");

  const { order, isNew } = await db.$transaction(async (tx) => {
    // Locks the cart, so the same cart cannot be ordered twice at once.
    await tx.$queryRaw`SELECT "id" FROM "cart" WHERE "id" = ${cartId}::uuid FOR UPDATE`;
    const repeat = await tx.order.findUnique({ where: { checkoutKey } });
    if (repeat) return { order: repeat, isNew: false };
    const cart = await tx.cart.findUnique({ where: { id: cartId }, include: { items: true } });
    if (!cart || cart.items.length === 0) throw new OrderProblem("Your cart is empty.");
    if (cart.items.some((item) => item.quantity < 1 || item.quantity > MAX_QUANTITY)) throw new OrderProblem("Check the amounts in your cart.");
    await takeStock(tx, cart.items, "Order placed");

    // Read after the rows are locked, so prices cannot change before the order is saved.
    const variants = await tx.variant.findMany({
      where: { id: { in: cart.items.map((item) => item.variantId) } },
      include: { images: { orderBy: { position: "asc" }, take: 1 }, product: { include: { images: { orderBy: { position: "asc" }, take: 1 } } } },
    });
    const lines = cart.items.map((item) => {
      const variant = variants.find((candidate) => candidate.id === item.variantId)!;
      if (!canSell(variant.product, settings)) throw new OrderProblem(`${variant.product.name} is no longer sold.`);
      return { variant, price: variant.price, quantity: item.quantity };
    });

    const coupon = cart.couponCode ? await tx.coupon.findUnique({ where: { code: cart.couponCode } }) : null;
    if (cart.couponCode) {
      const problem = couponProblem(coupon, lines.reduce((sum, item) => sum + item.price * item.quantity, 0), new Date());
      if (problem) throw new OrderProblem(`${problem} Remove the code to continue.`);
      const used = await tx.$executeRaw`UPDATE "coupon" SET "uses" = "uses" + 1 WHERE "id" = ${coupon!.id}::uuid AND ("maxUses" IS NULL OR "uses" < "maxUses")`;
      if (used === 0) throw new OrderProblem("This code has been used up. Remove it to continue.");
    }

    const totals = orderTotals(lines, coupon, method, settings.tax);
    if (totals.total !== expectedTotal) throw new OrderProblem(`The total is now ${formatMoney(totals.total, settings.store.currency)}. Check it, then order again.`);

    const { lineTaxes, ...amounts } = totals;
    const saved = await tx.order.create({
      data: {
        ...amounts,
        accessKey: randomBytes(24).toString("base64url"),
        checkoutKey,
        userId,
        email,
        shipTo,
        currency: settings.store.currency,
        taxIncluded: settings.tax.included,
        couponCode: cart.couponCode,
        shippingMethod: method.name,
        paymentMethod,
        status: paymentMethod === "COD" ? "PROCESSING" : "PENDING",
        expiresAt: paymentMethod === "ONLINE" ? new Date(Date.now() + HOLD_MINUTES * 60_000) : null,
        items: {
          create: lines.map(({ variant, price, quantity }, index) => ({
            variantId: variant.id,
            productId: variant.productId,
            name: variant.product.name,
            variantName: variant.name,
            sku: variant.sku,
            price,
            quantity,
            tax: lineTaxes[index],
            mediaId: (variant.images[0] ?? variant.product.images[0])?.mediaId,
          })),
        },
        events: { create: { message: "Order placed" } },
      },
    });
    await tx.cartItem.deleteMany({ where: { cartId } });
    await tx.cart.update({ where: { id: cartId }, data: { couponCode: null } });
    return { order: saved, isNew: true };
  });
  if (!isNew) return order;

  await trySendMail({
    to: order.email,
    subject: `Order ${order.number} received`,
    text: `Thank you for your order. The total is ${formatMoney(order.total, order.currency)}.${paymentMethod === "BANK" ? `\n\nPay by bank transfer and use ${order.number} as the reference:\n${settings.payments.bankDetails}` : ""}\n\nSee your order:\n${orderUrl(order)}`,
  });
  return order;
}

async function lockOrder(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT "id" FROM "orders" WHERE "id" = ${id}::uuid FOR UPDATE`;
  return tx.order.findUnique({ where: { id }, include: { items: true, refunds: true } });
}

async function moveOrder(tx: Tx, order: { id: string; couponCode: string | null; status: string; items: { variantId: string | null; quantity: number }[] }, status: OrderStatus, message: string, actorId?: string) {
  if (returnsStock(status)) {
    for (const { variantId, quantity } of [...order.items].sort((a, b) => (a.variantId ?? "").localeCompare(b.variantId ?? ""))) {
      if (!variantId) continue;
      await tx.variant.update({ where: { id: variantId }, data: { stock: { increment: quantity } } });
      await tx.stockChange.create({ data: { variantId, change: quantity, reason: message, actorId } });
    }
    if (status === "CANCELLED" && order.couponCode) {
      await tx.coupon.updateMany({ where: { code: order.couponCode, uses: { gt: 0 } }, data: { uses: { decrement: 1 } } });
    }
  }
  await tx.order.update({ where: { id: order.id }, data: { status, expiresAt: null, events: { create: { message, actorId } } } });
}

/** Staff moves an order one allowed step. */
export async function changeStatus(id: string, status: OrderStatus, actor: Actor, tracking?: { carrier: string; trackingNumber: string; trackingUrl: string }) {
  const order = await db.$transaction(async (tx) => {
    const current = await lockOrder(tx, id);
    if (!current || !nextStatuses(current).includes(status)) throw new OrderProblem("This order cannot move to that step.");
    await moveOrder(tx, current, status, `Order is now: ${STATUS_LABEL[status].toLowerCase()}`, actor.id);
    if (status === "SHIPPED" && tracking) await tx.order.update({ where: { id }, data: tracking });
    return tx.order.findUniqueOrThrow({ where: { id } });
  });
  const extra = order.status === "SHIPPED" && order.trackingNumber ? `\nTracking: ${order.carrier} ${order.trackingNumber} ${order.trackingUrl}` : "";
  await trySendMail({ to: order.email, subject: `Order ${order.number}: ${STATUS_LABEL[status].toLowerCase()}`, text: `Your order is now: ${STATUS_LABEL[status].toLowerCase()}.${extra}\n\nSee your order:\n${orderUrl(order)}` });
}

/** Staff confirms that cash or a bank transfer has arrived. Online payments cannot be marked by hand. */
export async function confirmManualPayment(id: string, actor: Actor) {
  await db.$transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    if (!order || order.paymentMethod === "ONLINE" || order.paymentStatus !== "UNPAID" || ["CANCELLED", "RETURNED"].includes(order.status)) throw new OrderProblem("This payment cannot be confirmed.");
    await tx.order.update({ where: { id }, data: { paymentStatus: "PAID", events: { create: { message: "Payment received", actorId: actor.id } } } });
    if (order.status === "PENDING") await moveOrder(tx, order, "PROCESSING", "Order is now: being prepared", actor.id);
  });
}

/** Records money that staff has already sent back. It does not move money itself. */
export async function recordRefund(id: string, refund: { amount: number; reason: string; reference: string }, actor: Actor) {
  await db.$transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    const returned = order?.refunds.reduce((sum, item) => sum + item.amount, 0) ?? 0;
    if (!order || !["PAID", "PARTLY_REFUNDED"].includes(order.paymentStatus)) throw new OrderProblem("Only a paid order can be refunded.");
    if (refund.amount < 1 || returned + refund.amount > order.total) throw new OrderProblem("The refund is more than what is left to return.");
    await tx.refund.create({ data: { ...refund, orderId: id, actorId: actor.id } });
    await tx.order.update({
      where: { id },
      data: {
        paymentStatus: returned + refund.amount === order.total ? "REFUNDED" : "PARTLY_REFUNDED",
        events: { create: { message: `Refund recorded: ${formatMoney(refund.amount, order.currency)}`, actorId: actor.id } },
      },
    });
  });
}

/** Gives back stock held by online orders that were never paid, and clears records nobody needs any more. */
export async function releaseExpired() {
  const now = new Date();
  await db.throttle.deleteMany({ where: { resetAt: { lt: now } } });
  await db.cart.deleteMany({ where: { userId: null, updatedAt: { lt: new Date(now.getTime() - 60 * 86_400_000) } } });
  const expired = await db.order.findMany({ where: { status: "PENDING", expiresAt: { lt: now } }, select: { id: true }, take: 20 });
  for (const { id } of expired) await cancelUnpaid(id);
}

async function cancelUnpaid(id: string) {
  await db.$transaction(async (tx) => {
    const order = await lockOrder(tx, id);
    if (order?.status === "PENDING" && order.paymentStatus === "UNPAID") await moveOrder(tx, order, "CANCELLED", "Cancelled: payment did not arrive in time");
  });
}

type ProviderEvent = { id: string; type: string; data: { object: { id: string; client_reference_id?: string | null; payment_status?: string; amount_total?: number; currency?: string } } };

/** Handles a provider message whose signature has already been checked. Repeats do nothing. */
export async function handlePaymentEvent(event: ProviderEvent) {
  const session = event.data.object;
  const id = z.uuid().safeParse(session.client_reference_id);
  if (!id.success) return;
  const paid = ["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type) && session.payment_status === "paid";
  if (!paid) {
    if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") await cancelUnpaid(id.data);
    return;
  }

  await db.$transaction(async (tx) => {
    const order = await lockOrder(tx, id.data);
    if (!order || order.paymentMethod !== "ONLINE") return;
    const first = await tx.paymentEvent.createMany({ data: { id: event.id, type: event.type }, skipDuplicates: true });
    if (first.count === 0 || order.paymentStatus !== "UNPAID") return;
    if (session.amount_total !== order.total || session.currency?.toUpperCase() !== order.currency) {
      await tx.orderEvent.create({ data: { orderId: order.id, message: "Payment amount does not match this order. Check it with the payment provider." } });
      return;
    }
    await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "PAID", paymentRef: session.id, expiresAt: null, events: { create: { message: "Payment confirmed by the provider" } } } });
    if (order.status === "PENDING") {
      await moveOrder(tx, order, "PROCESSING", "Order is now: being prepared");
    } else {
      await tx.orderEvent.create({ data: { orderId: order.id, message: "Payment arrived after the order was cancelled. Refund it with the payment provider." } });
    }
  });
}
