import { revalidateTag } from "next/cache";
import { handlePaymentEvent } from "@/lib/orders";
import { validSignature } from "@/lib/stripe";

/** The only place where an online payment can become "paid". */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Online payment is not set up", { status: 404 });
  const body = await request.text();
  if (!validSignature(body, request.headers.get("stripe-signature"), secret)) return new Response("Invalid signature", { status: 400 });
  await handlePaymentEvent(JSON.parse(body));
  revalidateTag("catalog", { expire: 0 });
  return Response.json({ received: true });
}
