import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { payAgain } from "@/app/actions/checkout";
import { OrderView } from "@/components/order-view";
import { db } from "@/lib/db";
import { getUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

// The private link must not travel to other sites.
export const metadata: Metadata = { title: "Your order", referrer: "no-referrer" };

async function OrderDetails({ params, searchParams }: PageProps<"/orders/[number]">) {
  const [{ number }, { key }, user, settings] = await Promise.all([params, searchParams, getUser(), getSettings()]);
  if (!/^\d{1,9}$/.test(number)) notFound();
  const order = await db.order.findUnique({ where: { number: Number(number) }, include: { items: true, refunds: true, events: { orderBy: { createdAt: "asc" } } } });
  // Only the owner or someone with the private link may see it. Others learn nothing.
  if (!order || !(order.accessKey === key || (user && order.userId === user.id))) notFound();
  const waiting = order.status === "PENDING";

  return (
    <>
      <h1 className="text-4xl sm:text-6xl">Order {order.number}</h1>
      <p className="mb-12 mt-4 max-w-prose text-muted">
        {waiting && order.paymentMethod === "ONLINE" ? "We are waiting for your payment. This page updates once our payment provider confirms it." : waiting ? "Your items are held. We start preparing them when your payment arrives." : `Updates go to ${order.email}.`}
      </p>
      {waiting && order.paymentMethod === "BANK" && (
        <section className="mb-12 bg-surface p-6">
          <h2 className="text-xl">Pay by bank transfer</h2>
          <p className="mt-3 whitespace-pre-line">{settings.payments.bankDetails}</p>
          <p className="mt-3">Use <strong>{order.number}</strong> as the reference.</p>
        </section>
      )}
      {waiting && order.paymentMethod === "ONLINE" && (
        <form action={payAgain} className="mb-12">
          <input type="hidden" name="number" value={order.number} />
          <input type="hidden" name="key" value={order.accessKey} />
          <button type="submit" className="button-primary">Pay now</button>
        </form>
      )}
      <OrderView order={order} taxLabel={settings.tax.label} />
    </>
  );
}

export default function OrderPage(props: PageProps<"/orders/[number]">) {
  return <div className="wrap-page min-h-svh py-12 sm:py-16"><Suspense fallback={<p role="status">Loading your order…</p>}><OrderDetails {...props} /></Suspense></div>;
}
