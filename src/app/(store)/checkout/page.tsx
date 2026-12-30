import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { checkout } from "@/app/actions/checkout";
import { AddressFields } from "@/components/address-fields";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { Totals } from "@/components/order-view";
import { Thumb } from "@/components/thumb";
import { getCart, priceCart } from "@/lib/cart";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { METHOD_LABEL } from "@/lib/order-rules";
import { paymentOptions } from "@/lib/orders";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Checkout" };

const choice = "flex min-h-14 items-center gap-4 bg-ground px-4 py-3 has-checked:shadow-[inset_0_0_0_2px_var(--primary)]";

async function CheckoutForm({ searchParams }: Pick<PageProps<"/checkout">, "searchParams">) {
  const [{ delivery }, user, cart] = await Promise.all([searchParams, getUser(), getCart()]);
  const { lines, totals, method, settings, couponError, ready } = await priceCart(cart, typeof delivery === "string" ? delivery : undefined);
  if (!ready || couponError) redirect("/cart");
  const { currency } = settings.store;
  const address = user ? await db.address.findFirst({ where: { userId: user.id }, orderBy: { isDefault: "desc" } }) : null;
  const payments = paymentOptions(settings);

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-4">
        {settings.shipping.methods.length > 1 && (
          <nav aria-labelledby="delivery" className="panel">
            <h2 id="delivery" className="text-2xl">Delivery</h2>
            <ul className="mt-5 space-y-2">
              {settings.shipping.methods.map((option) => (
                <li key={option.id}>
                  <Link href={`/checkout?delivery=${option.id}`} replace scroll={false} aria-current={option.id === method.id ? "true" : undefined} className="flex min-h-14 items-center justify-between gap-4 bg-ground px-4 py-3 aria-[current=true]:shadow-[inset_0_0_0_2px_var(--primary)]">
                    <span>{option.name}{option.estimate && <span className="block text-sm text-muted">{option.estimate}</span>}</span>
                    <span>{option.price === 0 || (option.freeFrom > 0 && totals.subtotal - totals.discount >= option.freeFrom) ? "Free" : formatMoney(option.price, currency)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <ActionForm action={checkout} className="space-y-4">
          <input type="hidden" name="checkoutKey" value={randomUUID()} />
          <input type="hidden" name="expectedTotal" value={totals.total} />
          <input type="hidden" name="shippingMethod" value={method.id} />
          <section className="panel">
            <h2 className="mb-5 text-2xl">Contact</h2>
            <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={user?.email} hint="We send your order details here." />
            {!user && <p className="mt-3 text-sm text-muted">You don’t need an account. <Link href="/login" className="text-link">Log in</Link> to use a saved address.</p>}
          </section>
          <section className="panel">
            <h2 className="mb-5 text-2xl">Delivery address</h2>
            <AddressFields countries={settings.shipping.countries} address={address ?? undefined} />
          </section>
          <div className="panel"><fieldset>
            <legend className="mb-5 text-2xl font-semibold [font-stretch:118%]">Payment</legend>
            {payments.length === 0 && <p className="text-bad">No payment method is switched on yet, so orders cannot be placed.</p>}
            <div className="space-y-2">
              {payments.map((option, index) => (
                <label key={option} className={choice}>
                  <input type="radio" name="paymentMethod" value={option} defaultChecked={index === 0} required className="size-5 accent-primary" />
                  <span>
                    {METHOD_LABEL[option]}
                    <span className="block text-sm text-muted">{{ COD: "Pay when your order arrives.", BANK: "We show the bank details after you order.", ONLINE: "You pay on our payment provider’s secure page." }[option]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset></div>
          <SubmitButton className="button-primary mt-4 min-h-13 w-full text-lg" disabled={payments.length === 0}>Place order for {formatMoney(totals.total, currency)}</SubmitButton>
        </ActionForm>
      </div>
      <section aria-label="Order summary" className="panel order-first space-y-6 self-start lg:sticky lg:top-24 lg:order-none">
        <ul className="space-y-3">
          {lines.map((line) => (
            <li key={line.variantId} className="flex items-center gap-4">
              <Thumb id={line.image?.id} />
              <span className="flex-1">{line.quantity} × {line.name}<span className="block text-sm text-muted">{line.variantName}</span></span>
              <span className="tabular-nums">{formatMoney(line.price * line.quantity, currency)}</span>
            </li>
          ))}
        </ul>
        <Totals amounts={totals} currency={currency} taxLabel={settings.tax.label} taxIncluded={settings.tax.included} shippingName={method.name} />
      </section>
    </div>
  );
}

export default function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  return (
    <div className="wrap-page min-h-svh py-12 sm:py-16">
      <h1 className="text-4xl sm:text-6xl">Checkout</h1>
      <Suspense fallback={<p className="mt-5 text-muted" role="status">Loading checkout…</p>}><CheckoutForm searchParams={searchParams} /></Suspense>
    </div>
  );
}
