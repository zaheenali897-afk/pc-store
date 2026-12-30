import Image from "next/image";
import type { Order, OrderEvent, OrderItem, Refund } from "@/generated/prisma/client";
import { formatMoney } from "@/lib/money";
import { METHOD_LABEL, PAYMENT_LABEL, STATUS_LABEL, type OrderStatus, type PaymentMethod } from "@/lib/order-rules";
import { addressSchema, type ShipTo } from "@/lib/orders";
import { mediaUrl } from "@/lib/site";

export function countryName(code: string) {
  return new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code;
}

export const formatDate = (date: Date, time = false) => date.toLocaleString("en", { dateStyle: "medium", ...(time && { timeStyle: "short" }), timeZone: "UTC" }) + (time ? " UTC" : "");

export function AddressLines({ address }: { address: ShipTo }) {
  return (
    <address className="whitespace-pre-line not-italic text-muted">
      {[address.name, address.line1, address.line2, [address.city, address.region, address.postalCode].filter(Boolean).join(", "), countryName(address.country), address.phone].filter(Boolean).join("\n")}
    </address>
  );
}

export function Totals({ amounts, currency, taxLabel, taxIncluded, shippingName }: { amounts: { subtotal: number; discount: number; shipping: number; tax: number; total: number }; currency: string; taxLabel: string; taxIncluded: boolean; shippingName: string }) {
  const rows: [string, string][] = [
    ["Items", formatMoney(amounts.subtotal, currency)],
    ...(amounts.discount ? [["Discount", `−${formatMoney(amounts.discount, currency)}`] as [string, string]] : []),
    [shippingName, amounts.shipping ? formatMoney(amounts.shipping, currency) : "Free"],
    ...(amounts.tax ? [[taxIncluded ? `Includes ${taxLabel}` : taxLabel, formatMoney(amounts.tax, currency)] as [string, string]] : []),
  ];
  return (
    <dl className="space-y-2 tabular-nums">
      {rows.map(([label, value]) => <div key={label} className="flex justify-between gap-6"><dt className="text-muted">{label}</dt><dd>{value}</dd></div>)}
      <div className="flex justify-between gap-6 border-t border-line pt-3 text-xl font-semibold"><dt>Total</dt><dd data-testid="total">{formatMoney(amounts.total, currency)}</dd></div>
    </dl>
  );
}

type FullOrder = Order & { items: OrderItem[]; events: OrderEvent[]; refunds: Refund[] };

/** Shared by the customer's order page and the admin. */
export function OrderView({ order, taxLabel }: { order: FullOrder; taxLabel: string }) {
  const address = addressSchema.parse(order.shipTo);
  return (
    <div className="grid gap-14 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-12">
        <section aria-label="Items">
          <ul className="border-t border-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-5 border-b border-line py-4">
                <div className="relative h-18 w-24 shrink-0 bg-surface">{item.mediaId && <Image src={mediaUrl(item.mediaId)} alt="" fill sizes="6rem" className="object-contain p-1.5" />}</div>
                <div className="flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-muted">{item.variantName}, SKU {item.sku}</p>
                  <p className="text-sm text-muted">{item.quantity} × {formatMoney(item.price, order.currency)}</p>
                </div>
                <p className="tabular-nums">{formatMoney(item.price * item.quantity, order.currency)}</p>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl">Progress</h2>
          <ol className="mt-5 space-y-4 border-l border-line pl-5">
            {order.events.map((event) => <li key={event.id}>{event.message}<span className="block text-sm text-muted">{formatDate(event.createdAt, true)}</span></li>)}
          </ol>
        </section>
      </div>
      <div className="space-y-9 self-start bg-surface p-6 sm:p-8">
        <dl className="space-y-2">
          <div><dt className="sr-only">Status</dt><dd className="text-2xl font-semibold" data-testid="order-status">{STATUS_LABEL[order.status as OrderStatus]}</dd></div>
          <div><dt className="sr-only">Payment</dt><dd className="text-muted">{METHOD_LABEL[order.paymentMethod as PaymentMethod]}, {PAYMENT_LABEL[order.paymentStatus].toLowerCase()}</dd></div>
        </dl>
        {order.trackingNumber && (
          <p>Tracking: {order.carrier} {order.trackingUrl ? <a href={order.trackingUrl} rel="noopener" className="text-link">{order.trackingNumber}</a> : order.trackingNumber}</p>
        )}
        <Totals amounts={order} currency={order.currency} taxLabel={taxLabel} taxIncluded={order.taxIncluded} shippingName={order.shippingMethod} />
        {order.refunds.map((refund) => <p key={refund.id} className="text-sm text-muted">Refunded {formatMoney(refund.amount, order.currency)} on {formatDate(refund.createdAt)}</p>)}
        <div><h2 className="mb-2 text-lg">Delivery address</h2><AddressLines address={address} /></div>
      </div>
    </div>
  );
}
