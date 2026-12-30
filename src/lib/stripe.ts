import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Hosted card page. Card details go only to Stripe. Switched on when both keys are set. */
export const onlinePaymentReady = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

export async function createPaymentPage(order: { id: string; number: number; total: number; currency: string; email: string; expiresAt: Date }, returnUrl: string) {
  const form = new URLSearchParams({
    mode: "payment",
    client_reference_id: order.id,
    customer_email: order.email,
    success_url: returnUrl,
    cancel_url: returnUrl,
    expires_at: String(Math.floor(order.expiresAt.getTime() / 1000)),
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": order.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(order.total),
    "line_items[0][price_data][product_data][name]": `Order ${order.number}`,
  });
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Idempotency-Key": order.id },
    body: form,
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Payment provider answered ${response.status}`);
  const session: { id: string; url: string } = await response.json();
  return session;
}

/** Checks that a message really came from the provider and is recent. */
export function validSignature(body: string, header: string | null, secret: string, now = Date.now()) {
  const parts = (header ?? "").split(",").map((part) => part.split("=", 2));
  const time = parts.find(([key]) => key === "t")?.[1];
  if (!time || !/^\d+$/.test(time) || Math.abs(now / 1000 - Number(time)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${time}.${body}`).digest();
  return parts.some(([key, value]) => {
    const given = Buffer.from(key === "v1" ? (value ?? "") : "", "hex");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
