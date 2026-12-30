import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import type { ProductCardData } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { mediaUrl } from "@/lib/site";
import { Stars } from "@/components/stars";

export function Price({ price, compareAtPrice, currency, from = false }: { price: number; compareAtPrice: number | null; currency: string; from?: boolean }) {
  return (
    <span className="tabular-nums">
      {from && <span className="font-normal text-muted">From </span>}
      {formatMoney(price, currency)}
      {compareAtPrice !== null && (
        <>
          {" "}
          <s className="font-normal text-muted"><span className="sr-only">Was </span>{formatMoney(compareAtPrice, currency)}</s>
        </>
      )}
    </span>
  );
}

export function ProductCard({ product, currency, priority = false }: { product: ProductCardData; currency: string; priority?: boolean }) {
  return (
    <article className="group relative">
      <div className="relative aspect-4/3 overflow-hidden bg-surface">
        {product.image ? (
          <ViewTransition name={`product-${product.slug}`} share="product" default="none">
            <Image src={mediaUrl(product.image.id)} alt={product.image.alt} fill sizes="(min-width: 1024px) 28rem, (min-width: 640px) 45vw, 92vw" priority={priority} className="object-contain p-5 transition-transform duration-500 group-hover:scale-104" />
          </ViewTransition>
        ) : (
          <p className="grid h-full place-items-center text-sm text-muted">No photo yet</p>
        )}
        {product.isDemo && <span className="absolute left-0 top-0 bg-ground px-2.5 py-1 text-xs text-muted">Sample</span>}
      </div>
      <h3 className="mt-4 text-lg leading-snug">
        <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">{product.name}</Link>
      </h3>
      <p className="mt-1 text-sm text-muted">{product.brand}</p>
      <p className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 font-semibold">
        <Price {...product} currency={currency} />
        {!product.inStock && <span className="text-sm font-normal text-muted">Out of stock</span>}
      </p>
      {product.rating && <Stars {...product.rating} className="mt-2" />}
    </article>
  );
}

export function ProductGrid({ products, currency }: { products: ProductCardData[]; currency: string }) {
  return (
    <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product, index) => (
        <li key={product.id}><ProductCard product={product} currency={currency} priority={index === 0} /></li>
      ))}
    </ul>
  );
}
