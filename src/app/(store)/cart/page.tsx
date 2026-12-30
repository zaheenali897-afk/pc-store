import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { applyCoupon, removeCartItem, removeCoupon, updateCartItem } from "@/app/actions/cart";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { Totals } from "@/components/order-view";
import { getCart, MAX_QUANTITY, priceCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { mediaUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Cart" };

async function CartContents() {
  const { lines, totals, couponCode, couponError, method, settings, ready } = await priceCart(await getCart());
  const { currency } = settings.store;
  if (lines.length === 0) {
    return (
      <>
        <p className="mt-5 text-muted">Your cart is empty.</p>
        <Link href="/shop" className="button-primary mt-8">Browse the shop</Link>
      </>
    );
  }
  return (
    <div className="mt-10 grid gap-14 lg:grid-cols-[1.6fr_1fr]">
      <ul className="border-t border-line">
        {lines.map((line) => (
          <li key={line.variantId} className="grid grid-cols-[6rem_1fr] gap-5 border-b border-line py-6 sm:grid-cols-[9rem_1fr_auto]">
            <div className="relative aspect-4/3 bg-surface">{line.image && <Image src={mediaUrl(line.image.id)} alt="" fill sizes="9rem" className="object-contain p-2" />}</div>
            <div>
              <h2 className="text-lg"><Link href={`/products/${line.slug}`} className="hover:text-accent">{line.name}</Link></h2>
              <p className="mt-1 text-sm text-muted">{line.variantName}, {formatMoney(line.price, currency)} each</p>
              {line.problem && <p className="mt-2 text-bad">{line.problem}</p>}
              <div className="mt-4 flex flex-wrap items-end gap-2">
                <ActionForm action={updateCartItem} className="flex items-end gap-2">
                  <input type="hidden" name="variantId" value={line.variantId} />
                  <input aria-label={`Quantity of ${line.name}`} name="quantity" type="number" inputMode="numeric" min={1} max={MAX_QUANTITY} defaultValue={line.quantity} key={line.quantity} required className="field w-20" />
                  <SubmitButton className="button-quiet px-4">Update</SubmitButton>
                </ActionForm>
                <form action={removeCartItem}>
                  <input type="hidden" name="variantId" value={line.variantId} />
                  <button type="submit" className="min-h-11 px-3 text-muted hover:text-ink" aria-label={`Remove ${line.name}`}>Remove</button>
                </form>
              </div>
            </div>
            <p className="col-start-2 font-semibold tabular-nums sm:col-start-3">{formatMoney(line.price * line.quantity, currency)}</p>
          </li>
        ))}
      </ul>
      <section aria-label="Summary" className="space-y-7 self-start bg-surface p-6 sm:p-8 lg:sticky lg:top-24">
        <Totals amounts={totals} currency={currency} taxLabel={settings.tax.label} taxIncluded={settings.tax.included} shippingName={method.name} />
        {couponCode ? (
          <form action={removeCoupon} className="flex items-center justify-between gap-4">
            <p>Code {couponCode}{couponError && <span className="block text-sm text-bad">{couponError}</span>}</p>
            <button type="submit" className="min-h-11 text-muted hover:text-ink">Remove code</button>
          </form>
        ) : (
          <ActionForm action={applyCoupon} className="flex flex-wrap items-end gap-2">
            <Field label="Discount code" name="code" autoComplete="off" maxLength={40} className="min-w-36 flex-1" />
            <SubmitButton className="button-quiet bg-ground">Apply</SubmitButton>
          </ActionForm>
        )}
        {ready ? <Link href="/checkout" className="button-primary w-full">Go to checkout</Link> : <p className="text-bad">Fix the items marked in your cart to continue.</p>}
      </section>
    </div>
  );
}

export default function CartPage() {
  return (
    <div className="wrap-page min-h-[70svh] py-12 sm:py-16">
      <h1 className="text-4xl sm:text-6xl">Your cart</h1>
      <Suspense fallback={<p className="mt-5 text-muted" role="status">Loading your cart…</p>}><CartContents /></Suspense>
    </div>
  );
}
