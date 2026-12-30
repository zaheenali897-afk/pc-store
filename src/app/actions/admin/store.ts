"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form";
import { parseMoney } from "@/lib/money";
import { ORDER_STATUSES } from "@/lib/order-rules";
import { changeStatus, confirmManualPayment, OrderProblem, recordRefund } from "@/lib/orders";
import { requireAdmin } from "@/lib/session";
import { settingSchemas, type SettingKey } from "@/lib/settings";
import { onlinePaymentReady } from "@/lib/stripe";

export async function saveSettings(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const key = z.enum(Object.keys(settingSchemas) as [SettingKey]).parse(data.get("id"));
  const input = settingSchemas[key].safeParse(JSON.parse(z.string().max(500_000).parse(data.get("value"))));
  if (!input.success) return { error: firstError(input.error) };
  if ("online" in input.data && input.data.online && !onlinePaymentReady()) return { error: "Online payment needs the provider’s keys on the server first. See docs/SETUP.md." };
  if ("bank" in input.data && input.data.bank && !input.data.bankDetails) return { error: "Add your bank details before switching on bank transfer." };
  await db.setting.upsert({ where: { key }, create: { key, value: input.data }, update: { value: input.data } });
  await audit(admin, "Changed settings", key);
  updateTag("settings");
  return { message: "Saved." };
}

/** Runs one order step and shows the reason when it is not allowed. */
async function orderStep(step: () => Promise<void>): Promise<FormState> {
  try {
    await step();
  } catch (error) {
    if (error instanceof OrderProblem) return { error: error.message };
    throw error;
  }
  updateTag("catalog");
  refresh();
  return { message: "Saved." };
}

const trackingUrl = z.union([z.url({ protocol: /^https$/, error: "Use a tracking link that starts with https://" }), z.literal("")]);

export async function setOrderStatus(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const input = z.object({ id: z.uuid(), status: z.enum(ORDER_STATUSES), carrier: z.string().trim().max(60).default(""), trackingNumber: z.string().trim().max(80).default(""), trackingUrl: trackingUrl.default("") }).safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  const { id, status, ...tracking } = input.data;
  return orderStep(async () => {
    await changeStatus(id, status, admin, tracking);
    await audit(admin, `Moved an order to ${status.toLowerCase()}`, id);
  });
}

export async function markPaid(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = z.uuid().parse(data.get("id"));
  return orderStep(async () => {
    await confirmManualPayment(id, admin);
    await audit(admin, "Confirmed a payment", id);
  });
}

export async function addRefund(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const input = z.object({ id: z.uuid(), amount: z.string(), reason: z.string().trim().min(1, "Give a reason").max(300), reference: z.string().trim().max(100) }).safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  const order = await db.order.findUniqueOrThrow({ where: { id: input.data.id } });
  const amount = parseMoney(input.data.amount, order.currency);
  if (amount === null) return { error: "Enter an amount such as 49.90." };
  return orderStep(async () => {
    await recordRefund(order.id, { ...input.data, amount }, admin);
    await audit(admin, "Recorded a refund", `Order ${order.number}`);
  });
}

export async function updateCustomer(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const { id, change } = z.object({ id: z.string().max(100), change: z.enum(["close", "open", "make-admin", "remove-admin"]) }).parse(Object.fromEntries(data));
  if (id === admin.id) return { error: "You cannot change your own access. Ask another admin." };
  const update = { close: { disabled: true }, open: { disabled: false }, "make-admin": { role: "admin" }, "remove-admin": { role: "customer" } }[change];
  const [user] = await db.$transaction([db.user.update({ where: { id }, data: update }), db.session.deleteMany({ where: { userId: id } })]);
  await audit(admin, { close: "Closed an account", open: "Opened an account", "make-admin": "Gave admin access", "remove-admin": "Removed admin access" }[change], user.email);
  refresh();
  return { message: "Saved. This person has to log in again." };
}

export async function moderateReview(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const { id, status } = z.object({ id: z.uuid(), status: z.enum(["APPROVED", "REJECTED", "DELETE"]) }).parse(Object.fromEntries(data));
  const review = status === "DELETE" ? await db.review.delete({ where: { id } }) : await db.review.update({ where: { id }, data: { status } });
  await audit(admin, { APPROVED: "Approved a review", REJECTED: "Rejected a review", DELETE: "Deleted a review" }[status], review.title);
  updateTag("catalog");
  refresh();
  return {};
}

/** For feedback that arrived another way. It is labelled on the site and never counts towards the score. */
export async function addReview(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const line = (max: number) => z.string().trim().min(1).max(max);
  const input = z.object({ productId: z.uuid("Choose a product"), authorName: line(80), rating: z.coerce.number().int().min(1).max(5), title: line(100), body: line(3000) }).safeParse(Object.fromEntries(data));
  if (!input.success) return { error: firstError(input.error) };
  await db.review.create({ data: { ...input.data, status: "APPROVED", addedById: admin.id } });
  await audit(admin, "Added a review by hand", input.data.title);
  updateTag("catalog");
  refresh();
  return { message: "Added. Visitors see that the store entered it." };
}
