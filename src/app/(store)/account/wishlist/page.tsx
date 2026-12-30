import { Suspense } from "react";
import { toggleWishlist } from "@/app/actions/account";
import { ProductCard } from "@/components/product-card";
import { getCards } from "@/lib/catalog";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

async function Wishlist() {
  const user = await requireUser();
  const [saved, { store }] = await Promise.all([db.wishlistItem.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }), getSettings()]);
  const products = await getCards(saved.map((item) => item.productId));
  if (products.length === 0) return <p className="mt-5 text-muted">Nothing saved yet. Use “Save to wishlist” on a product page.</p>;
  return (
    <ul className="mt-8 grid gap-6 sm:auto-rows-fr sm:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => (
        <li key={product.id} className="flex flex-col">
          <div className="flex-1"><ProductCard product={product} currency={store.currency} /></div>
          <form action={toggleWishlist}>
            <input type="hidden" name="productId" value={product.id} />
            <button type="submit" className="min-h-11 text-sm text-muted hover:text-ink" aria-label={`Remove ${product.name}`}>Remove</button>
          </form>
        </li>
      ))}
    </ul>
  );
}

export default function WishlistPage() {
  return <><h1 className="text-4xl sm:text-5xl">Wishlist</h1><Suspense fallback={<p className="mt-5 text-muted" role="status">Loading…</p>}><Wishlist /></Suspense></>;
}
