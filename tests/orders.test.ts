import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { db } from "@/lib/db";
import { changeStatus, confirmManualPayment, handlePaymentEvent, OrderProblem, placeOrder, recordRefund, releaseExpired } from "@/lib/orders";
import { settingSchemas, type Settings } from "@/lib/settings";
import { allowed } from "@/lib/throttle";

// These tests write to the database, so they refuse to run against a real one.
const { hostname } = new URL(process.env.DATABASE_URL ?? "");
if (hostname !== "localhost" && hostname !== "127.0.0.1") throw new Error("Database tests only run against a local database.");

const settings = Object.fromEntries(Object.entries(settingSchemas).map(([key, schema]) => [key, schema.parse({})])) as Settings;
settings.payments = { cod: true, bank: true, bankDetails: "Test bank", online: true };
const staff = { id: "test-staff" };
const mark = randomUUID().slice(0, 8);
let productId = "";
let variantId = "";

beforeAll(async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "test");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "test");
  vi.stubEnv("RESEND_API_KEY", "");
  const category = await db.category.create({ data: { slug: `test-${mark}`, name: "Test" } });
  const brand = await db.brand.create({ data: { slug: `test-${mark}`, name: "Test" } });
  const product = await db.product.create({ data: { slug: `test-${mark}`, name: "Test part", active: true, categoryId: category.id, brandId: brand.id, variants: { create: { name: "One", sku: `TEST-${mark}`, price: 1000 } } }, include: { variants: true } });
  productId = product.id;
  variantId = product.variants[0].id;
  await db.coupon.create({ data: { code: `T-${mark}`, kind: "PERCENT", value: 10, maxUses: 1 } });
});

beforeEach(() => db.variant.update({ where: { id: variantId }, data: { stock: 5, price: 1000 } }));

afterAll(async () => {
  await db.outboxEmail.deleteMany({ where: { to: `${mark}@example.com` } });
  await db.order.deleteMany({ where: { email: `${mark}@example.com` } });
  await db.product.delete({ where: { id: productId } });
  await db.category.delete({ where: { slug: `test-${mark}` } });
  await db.brand.delete({ where: { slug: `test-${mark}` } });
  await db.coupon.delete({ where: { code: `T-${mark}` } });
  await db.$disconnect();
});

async function buy(quantity: number, options: { total?: number; method?: "COD" | "BANK" | "ONLINE"; coupon?: string; key?: string; cartId?: string; country?: string } = {}) {
  const cartId = options.cartId ?? (await db.cart.create({ data: { couponCode: options.coupon, items: { create: { variantId, quantity } } } })).id;
  return placeOrder(
    { name: "Test", phone: "+1 555 0100", line1: "1 Test Street", line2: "", city: "Test", region: "", postalCode: "", country: options.country ?? "US", email: `${mark}@example.com`, shippingMethod: "standard", paymentMethod: options.method ?? "COD", checkoutKey: options.key ?? randomUUID(), expectedTotal: options.total ?? quantity * 1000 },
    cartId, null, settings,
  );
}
const stock = async () => (await db.variant.findUniqueOrThrow({ where: { id: variantId } })).stock;
const read = (id: string) => db.order.findUniqueOrThrow({ where: { id }, include: { events: true } });
const paid = (order: { id: string; total: number }, change = {}) => ({ id: `evt_${randomUUID()}`, type: "checkout.session.completed", data: { object: { id: `cs_${randomUUID()}`, client_reference_id: order.id, payment_status: "paid", amount_total: order.total, currency: "usd", ...change } } });

test("ten people who want the last item get exactly one between them", async () => {
  await db.variant.update({ where: { id: variantId }, data: { stock: 1 } });
  const results = await Promise.allSettled(Array.from({ length: 10 }, () => buy(1)));
  expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  for (const result of results) if (result.status === "rejected") expect(result.reason).toBeInstanceOf(OrderProblem);
  expect(await stock()).toBe(0);
});

test("pressing the button twice places one order", async () => {
  const cart = await db.cart.create({ data: { items: { create: { variantId, quantity: 2 } } } });
  const key = randomUUID();
  const orders = await Promise.all([buy(2, { cartId: cart.id, key }), buy(2, { cartId: cart.id, key })]);
  expect(orders[0].id).toBe(orders[1].id);
  expect(await stock()).toBe(3);
});

test("a changed price, an unknown country and too many items are refused, and stock stays", async () => {
  await db.variant.update({ where: { id: variantId }, data: { price: 1500 } });
  await expect(buy(1)).rejects.toThrow("The total is now $15.00");
  await expect(buy(1, { country: "FR" })).rejects.toThrow("do not deliver");
  await expect(buy(6, { total: 9000 })).rejects.toThrow("has 5 left");
  expect(await stock()).toBe(5);
});

test("a single-use code works once, and comes back when the order is cancelled", async () => {
  const code = `T-${mark}`;
  const results = await Promise.allSettled([buy(1, { coupon: code, total: 900 }), buy(1, { coupon: code, total: 900 })]);
  const orders = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({ discount: 100, total: 900 });
  await changeStatus(orders[0].id, "CANCELLED", staff);
  expect((await db.coupon.findUniqueOrThrow({ where: { code } })).uses).toBe(0);
  expect(await stock()).toBe(5);
});

test("staff cannot skip steps, and a cancelled order returns its stock only once", async () => {
  const order = await buy(2);
  await expect(changeStatus(order.id, "DELIVERED", staff)).rejects.toThrow("cannot move");
  const results = await Promise.allSettled([changeStatus(order.id, "CANCELLED", staff), changeStatus(order.id, "CANCELLED", staff)]);
  expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  expect(await stock()).toBe(5);
  expect((await read(order.id)).events.some((event) => event.actorId === staff.id)).toBe(true);
});

test("a bank order waits for the money, and refunds never exceed what was paid", async () => {
  const order = await buy(1, { method: "BANK" });
  await expect(changeStatus(order.id, "PROCESSING", staff)).rejects.toThrow("cannot move");
  await expect(recordRefund(order.id, { amount: 100, reason: "Test", reference: "" }, staff)).rejects.toThrow("Only a paid order");
  await confirmManualPayment(order.id, staff);
  expect(await read(order.id)).toMatchObject({ status: "PROCESSING", paymentStatus: "PAID" });
  await recordRefund(order.id, { amount: 600, reason: "Test", reference: "" }, staff);
  await expect(recordRefund(order.id, { amount: 401, reason: "Test", reference: "" }, staff)).rejects.toThrow("more than");
  expect((await read(order.id)).paymentStatus).toBe("PARTLY_REFUNDED");
  await recordRefund(order.id, { amount: 400, reason: "Test", reference: "" }, staff);
  expect((await read(order.id)).paymentStatus).toBe("REFUNDED");
});

test("an online order becomes paid only through a matching provider message, once", async () => {
  const order = await buy(1, { method: "ONLINE" });
  await expect(confirmManualPayment(order.id, staff)).rejects.toThrow("cannot be confirmed");
  await handlePaymentEvent(paid(order, { payment_status: "unpaid" }));
  await handlePaymentEvent(paid(order, { amount_total: 1 }));
  await handlePaymentEvent(paid(order, { currency: "eur" }));
  expect((await read(order.id)).paymentStatus).toBe("UNPAID");

  const event = paid(order);
  await Promise.all([handlePaymentEvent(event), handlePaymentEvent(event)]);
  const result = await read(order.id);
  expect(result).toMatchObject({ status: "PROCESSING", paymentStatus: "PAID" });
  expect(result.events.filter(({ message }) => message === "Payment confirmed by the provider")).toHaveLength(1);
});

test("an unpaid online order gives its stock back, and a late payment is flagged for a refund", async () => {
  const order = await buy(2, { method: "ONLINE" });
  expect(await stock()).toBe(3);
  await db.order.update({ where: { id: order.id }, data: { expiresAt: new Date(0) } });
  await releaseExpired();
  expect(await stock()).toBe(5);
  await handlePaymentEvent(paid(order));
  const result = await read(order.id);
  expect(result).toMatchObject({ status: "CANCELLED", paymentStatus: "PAID" });
  expect(result.events.some(({ message }) => message.includes("after the order was cancelled"))).toBe(true);
});

test("the attempt limit holds when many requests arrive at once", async () => {
  const subject = randomUUID();
  const results = await Promise.all(Array.from({ length: 8 }, () => allowed("test", 5, 60, subject)));
  expect(results.filter(Boolean)).toHaveLength(5);
  await db.throttle.deleteMany({ where: { key: { startsWith: "test:" } } });
});
