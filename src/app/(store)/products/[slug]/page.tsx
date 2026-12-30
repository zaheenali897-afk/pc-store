import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { submitReview, toggleWishlist } from "@/app/actions/account";
import { BuyBox } from "@/components/buy-box";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { Icon } from "@/components/icons";
import { ProductGrid } from "@/components/product-card";
import { Stars } from "@/components/stars";
import { getProduct, getRelated } from "@/lib/catalog";
import { db } from "@/lib/db";
import { currencyDigits } from "@/lib/money";
import { getUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { mediaUrl, siteUrl } from "@/lib/site";

type Props = PageProps<"/products/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return {
    title: product.seoTitle || product.name,
    description: product.seoDescription || product.summary,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: product.images[0] ? { images: [mediaUrl(product.images[0].media.id)] } : undefined,
    robots: product.isDemo ? { index: false } : undefined,
  };
}

async function WishlistButton({ productId }: { productId: string }) {
  const user = await getUser();
  if (!user) return <Link href="/login" className="mt-4 inline-flex min-h-11 items-center gap-2 hover:text-accent"><Icon name="heart" />Log in to save this</Link>;
  const saved = await db.wishlistItem.count({ where: { userId: user.id, productId } });
  return (
    <form action={toggleWishlist} className="mt-4">
      <input type="hidden" name="productId" value={productId} />
      <button type="submit" className="inline-flex min-h-11 items-center gap-2 hover:text-accent"><Icon name="heart" filled={saved > 0} />{saved ? "Remove from wishlist" : "Save to wishlist"}</button>
    </form>
  );
}

async function ReviewForm({ productId }: { productId: string }) {
  const user = await getUser();
  if (!user) return <p className="text-muted">Bought this? <Link href="/login" className="text-link text-ink">Log in</Link> to write a review.</p>;
  const [delivered, own] = await Promise.all([
    db.order.count({ where: { userId: user.id, status: "DELIVERED", items: { some: { productId } } } }),
    db.review.findUnique({ where: { productId_userId: { productId, userId: user.id } } }),
  ]);
  if (own) return <p className="text-muted">{own.status === "PENDING" ? "Thanks. Your review is waiting to be checked." : own.status === "APPROVED" ? "You reviewed this product." : "Your review was not published."}</p>;
  if (!delivered) return <p className="text-muted">You can review this product once your order has been delivered.</p>;
  return (
    <ActionForm action={submitReview} className="space-y-5">
      <h3 className="text-xl">Write a review</h3>
      <input type="hidden" name="productId" value={productId} />
      <Field as="select" label="Rating" name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} out of 5</option>)}</Field>
      <Field label="Title" name="title" required maxLength={100} />
      <Field as="textarea" label="Your review" name="body" required minLength={10} maxLength={3000} />
      <SubmitButton>Send review</SubmitButton>
    </ActionForm>
  );
}

async function Details({ params }: Pick<Props, "params">) {
  const [product, { store }] = await Promise.all([getProduct((await params).slug), getSettings()]);
  if (!product) notFound();
  const related = await getRelated(product.id, product.categoryId);
  const digits = currencyDigits(store.currency);
  const url = `${siteUrl()}/products/${product.slug}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.summary,
    brand: { "@type": "Brand", name: product.brand.name },
    image: product.images.map((image) => siteUrl() + mediaUrl(image.media.id)),
    sku: product.variants[0].sku,
    ...(product.rating && { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating.average.toFixed(1), reviewCount: product.rating.count } }),
    offers: product.variants.map((variant) => ({
      "@type": "Offer",
      name: variant.name,
      sku: variant.sku,
      price: (variant.price / 10 ** digits).toFixed(digits),
      priceCurrency: store.currency,
      availability: `https://schema.org/${variant.stock > 0 ? "InStock" : "OutOfStock"}`,
      url,
    })),
  };

  return (
    <div className="wrap-page py-8 sm:py-12">
      {!product.isDemo && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />}
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <ol className="flex flex-wrap gap-x-2">
          <li><Link href="/shop" className="hover:text-ink">Shop</Link> /</li>
          <li><Link href={`/shop/${product.category.slug}`} className="hover:text-ink">{product.category.name}</Link></li>
        </ol>
      </nav>
      <BuyBox
        slug={product.slug}
        name={product.name}
        variants={product.variants}
        images={product.images}
        currency={store.currency}
        demo={product.isDemo}
        intro={
          <>
            <p className="text-muted">{product.brand.name}</p>
            <h1 className="mt-2 text-4xl sm:text-5xl">{product.name}</h1>
            {product.rating && <Stars {...product.rating} className="mt-4" />}
            <p className="mt-4 text-muted">{product.summary}</p>
            {product.isDemo && <p className="mt-4 bg-surface px-4 py-3 text-sm">This is a sample product. It shows how the store works and is not for sale.</p>}
          </>
        }
      >
        <Suspense><WishlistButton productId={product.id} /></Suspense>
        <p className="mt-3 text-sm text-muted">See <Link href="/info/delivery" className="text-link">delivery</Link> and <Link href="/info/returns" className="text-link">returns</Link>.</p>
      </BuyBox>

      <div className="mt-20 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <section aria-labelledby="about">
          <h2 id="about" className="text-3xl">About this product</h2>
          <p className="mt-5 max-w-prose whitespace-pre-line leading-7">{product.description || product.summary}</p>
          {product.brand.description && (
            <>
              <h3 className="mt-10 text-xl">About {product.brand.name}</h3>
              <p className="mt-3 max-w-prose whitespace-pre-line text-muted">{product.brand.description}</p>
            </>
          )}
        </section>
        <section aria-labelledby="specs" className="panel self-start">
          <h2 id="specs" className="text-3xl">Specifications</h2>
          {product.specs.length > 0 ? (
            <dl className="mt-5">
              {product.specs.map((spec) => (
                <div key={spec.name} className="grid grid-cols-[2fr_3fr] gap-4 border-b border-line py-3 last:border-0">
                  <dt className="text-muted">{spec.name}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
            </dl>
          ) : <p className="mt-5 text-muted">Not added yet.</p>}
          {product.specSource && <p className="mt-4 text-sm text-muted">Source: <a href={product.specSource} rel="nofollow noopener" className="text-link">{URL.canParse(product.specSource) ? new URL(product.specSource).hostname : "manufacturer"}</a></p>}
        </section>
      </div>

      <section aria-labelledby="reviews" className={`mt-20 grid gap-x-12 gap-y-5 ${product.reviews.length ? "lg:grid-cols-[1.4fr_1fr]" : "max-w-xl"}`}>
        <div>
          <h2 id="reviews" className="text-3xl">Reviews</h2>
          {product.reviews.length === 0 && <p className="mt-5 text-muted">No reviews yet.</p>}
          {product.reviews.length > 0 && <ul className="mt-6 space-y-9">
            {product.reviews.map((review) => (
              <li key={review.id}>
                <Stars average={review.rating} />
                <h3 className="mt-2 text-lg">{review.title}</h3>
                <p className="mt-2 max-w-prose whitespace-pre-line text-muted">{review.body}</p>
                <p className="mt-2 text-sm">{review.authorName}, {review.createdAt.toLocaleDateString("en", { dateStyle: "long", timeZone: "UTC" })}{review.byStaff && ". Added by the store, not counted in the score."}</p>
              </li>
            ))}
          </ul>}
        </div>
        <Suspense><ReviewForm productId={product.id} /></Suspense>
      </section>

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-20">
          <h2 id="related" className="mb-10 text-3xl">More from the shop</h2>
          <ProductGrid products={related} currency={store.currency} />
        </section>
      )}
    </div>
  );
}

export default function ProductPage({ params }: Props) {
  return <Suspense fallback={<div className="wrap-page min-h-svh py-12" role="status">Loading product…</div>}><Details params={params} /></Suspense>;
}
