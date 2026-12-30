import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { addToCart } from "@/app/actions/cart";
import { ActionForm, SubmitButton } from "@/components/form";
import { Stars } from "@/components/stars";
import { Tilt } from "@/components/tilt";
import type { ProductCardData } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { mediaUrl } from "@/lib/site";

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
  const { slug, name, image, variantId } = product;
  return (
    <Tilt>
      <article className="group flex h-full flex-col bg-surface">
        <div className="studio relative aspect-4/3 overflow-hidden">
          {image ? (
            <ViewTransition name={`product-${slug}`} share="product" default="none">
              <Image src={mediaUrl(image.id)} alt={image.alt} fill sizes="(min-width: 1024px) 28rem, (min-width: 640px) 45vw, 92vw" priority={priority} className="object-contain p-6 transition-transform duration-500 group-hover:scale-106" />
            </ViewTransition>
          ) : (
            <p className="grid h-full place-items-center text-sm text-muted">No photo yet</p>
          )}
          {product.isDemo && <span className="absolute left-0 top-0 bg-ground/70 px-3 py-1 text-xs">Sample</span>}
        </div>
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <h3 className="text-xl leading-snug">
            <Link href={`/products/${slug}`} className="after:absolute after:inset-0">{name}</Link>
          </h3>
          <p className="mt-1 text-sm text-muted">{product.brand}</p>
          {product.rating && <Stars {...product.rating} className="mt-2" />}
          <dl className="mb-6 mt-4 space-y-1.5 text-sm">
            {product.specs.map((spec) => (
              <div key={spec.name} className="flex justify-between gap-4">
                <dt className="shrink-0 text-muted">{spec.name}</dt>
                <dd className="truncate" title={spec.value}>{spec.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-auto flex items-end justify-between gap-3">
            <p className="text-lg font-semibold">
              {product.isDemo && <span className="block text-xs font-normal text-muted">Sample price</span>}
              <Price {...product} currency={currency} />
            </p>
            {!product.inStock && <p className="text-sm text-muted">Out of stock</p>}
          </div>
          {product.inStock && !variantId && <Link href={`/products/${slug}`} className="button-quiet relative z-1 mt-4">Choose an option<span className="sr-only"> for {name}</span></Link>}
          {product.inStock && variantId && (
            <ActionForm action={addToCart} className="relative z-1 mt-4 grid gap-2 text-sm">
              <input type="hidden" name="variantId" value={variantId} />
              <input type="hidden" name="quantity" value="1" />
              <SubmitButton className="button-primary w-full text-base">Add to Cart<span className="sr-only">: {name}</span></SubmitButton>
            </ActionForm>
          )}
        </div>
      </article>
    </Tilt>
  );
}

export function ProductGrid({ products, currency }: { products: ProductCardData[]; currency: string }) {
  return (
    <ul className="grid gap-6 sm:auto-rows-fr sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product, index) => (
        <li key={product.id}><ProductCard product={product} currency={currency} priority={index === 0} /></li>
      ))}
    </ul>
  );
}
