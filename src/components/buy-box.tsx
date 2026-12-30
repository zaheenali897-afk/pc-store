"use client";

import Image from "next/image";
import { useState, ViewTransition } from "react";
import { addToCart } from "@/app/actions/cart";
import { ActionForm, SubmitButton } from "@/components/form";
import { Price } from "@/components/product-card";
import type { ProductDetail } from "@/lib/catalog";
import { mediaUrl } from "@/lib/site";

type Props = Pick<ProductDetail, "slug" | "name" | "variants" | "images"> & { currency: string; demo: boolean; intro: React.ReactNode; children: React.ReactNode };

/** Gallery and buying form. Choosing an option changes the pictures, price and stock together. */
export function BuyBox({ slug, name, variants, images, currency, demo, intro, children }: Props) {
  const [variantId, setVariantId] = useState((variants.find((variant) => variant.stock > 0) ?? variants[0]).id);
  const [picture, setPicture] = useState(0);
  const [zoom, setZoom] = useState<string>();
  const variant = variants.find((item) => item.id === variantId)!;
  const own = images.filter((image) => image.variantId === variantId);
  const shown = [...own, ...images.filter((image) => image.variantId === null)];
  const gallery = shown.length ? shown : images;
  const current = gallery[Math.min(picture, gallery.length - 1)]?.media;

  return (
    <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
      <div>
        {current ? (
          <ViewTransition name={`product-${slug}`} share="product" default="none">
            <button
              type="button"
              aria-label={zoom ? "Zoom out" : "Zoom in"}
              aria-pressed={Boolean(zoom)}
              className={`relative block aspect-4/3 w-full overflow-hidden studio ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
              onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                const point = event.detail === 0 ? "50% 50%" : `${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`;
                setZoom(zoom ? undefined : point);
              }}
              onPointerMove={(event) => {
                if (!zoom) return;
                const box = event.currentTarget.getBoundingClientRect();
                setZoom(`${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`);
              }}
            >
              <Image src={mediaUrl(current.id)} alt={current.alt || name} fill priority quality={75} sizes={zoom ? "200vw" : "(min-width: 1024px) 48rem, 100vw"} className="object-contain p-6 transition-transform duration-200 sm:p-10" style={zoom ? { transform: "scale(2.4)", transformOrigin: zoom } : undefined} />
            </button>
          </ViewTransition>
        ) : (
          <p className="grid aspect-4/3 place-items-center studio text-muted">No photo yet</p>
        )}
        {gallery.length > 1 && (
          <ul className="mt-3 flex gap-3 overflow-x-auto p-1">
            {gallery.map((image, index) => (
              <li key={image.id}>
                <button type="button" onClick={() => { setPicture(index); setZoom(undefined); }} aria-label={`Show picture ${index + 1} of ${gallery.length}`} aria-current={index === picture} className="relative block h-18 w-24 studio opacity-60 hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:outline-2 aria-[current=true]:outline-accent">
                  <Image src={mediaUrl(image.media.id)} alt="" fill sizes="6rem" className="object-contain p-1.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        {intro}
        <p className="mt-6 text-3xl font-semibold" aria-live="polite">{demo && <span className="mb-1 block text-sm font-normal text-muted">Sample price</span>}<Price price={variant.price} compareAtPrice={variant.compareAtPrice} currency={currency} /></p>
        <ActionForm action={addToCart} className="mt-6 space-y-6">
          {variants.length > 1 ? (
            <fieldset>
              <legend className="text-sm font-medium">Option</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {variants.map((item) => (
                  <label key={item.id} className="flex min-h-11 items-center bg-surface px-4 outline-1 -outline-offset-1 outline-line hover:bg-raised has-checked:bg-primary has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-accent">
                    <input type="radio" name="variantId" value={item.id} checked={item.id === variantId} onChange={() => { setVariantId(item.id); setPicture(0); setZoom(undefined); }} className="sr-only" />
                    {item.name}{item.stock === 0 && ", out of stock"}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <input type="hidden" name="variantId" value={variant.id} />
          )}
          <p aria-live="polite" className={variant.stock > 0 ? "text-good" : "text-bad"}>
            {variant.stock === 0 ? "Out of stock" : variant.stock <= 5 ? `In stock: ${variant.stock} left` : "In stock"}
            <span className="block text-sm text-muted">SKU {variant.sku}</span>
          </p>
          {variant.stock > 0 && (
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="quantity" className="block text-sm font-medium">Quantity</label>
                <input id="quantity" name="quantity" type="number" inputMode="numeric" min={1} max={Math.min(20, variant.stock)} defaultValue={1} required className="field mt-2 w-24" />
              </div>
              <SubmitButton className="button-primary flex-[1_0_9rem] whitespace-nowrap">Add to Cart</SubmitButton>
              <SubmitButton className="button-quiet flex-[1_0_9rem] whitespace-nowrap" name="next" value="checkout">Buy now</SubmitButton>
            </div>
          )}
        </ActionForm>
        {children}
      </div>
    </div>
  );
}
