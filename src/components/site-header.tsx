import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { getCart } from "@/lib/cart";
import { getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/site";

const iconLink = "relative grid size-11 place-items-center hover:text-accent";

export async function Brand() {
  const { store } = await getSettings();
  return (
    <Link href="/" className="flex min-h-11 items-center gap-3 text-lg font-semibold [font-stretch:120%]">
      {store.logoId ? (
        <Image src={mediaUrl(store.logoId)} alt={store.name} width={160} height={40} className="h-8 w-auto" />
      ) : (
        <>
          <svg viewBox="0 0 22 20" className="h-5" aria-hidden="true">
            <path d="M5 0h4L4 20H0Z" fill="var(--primary)" />
            <path d="M12 0h4l-5 20H7Z" fill="color-mix(in oklab, var(--primary), var(--accent))" />
            <path d="M18.500 0H22l-4.500 20H14Z" fill="var(--accent)" />
          </svg>
          {store.name}
        </>
      )}
    </Link>
  );
}

async function CartLink() {
  const cart = await getCart();
  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  return (
    <Link href="/cart" className={iconLink} aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
      <Icon name="cart" />
      <span aria-live="polite" className={count ? "absolute right-0 top-0.5 min-w-5 bg-primary px-1 text-center text-xs font-semibold leading-5 text-white" : "sr-only"}>
        {count}
        <span className="sr-only"> in cart</span>
      </span>
    </Link>
  );
}

export async function SiteHeader() {
  const [{ navigation }, categories] = await Promise.all([getSettings(), getCategories()]);
  return (
    <header className="sticky top-0 z-40 bg-ground/80 pt-[env(safe-area-inset-top)] backdrop-blur-lg [view-transition-name:header]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-primary focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <div className="wrap-page flex h-16 items-center gap-2">
        <Brand />
        <nav aria-label="Main" className="ml-8 hidden gap-1 lg:flex">
          {navigation.header.map((item) =>
            item.href === "/shop" ? (
              <details key={item.href} name="menu" className="group relative">
                <summary className="flex h-11 list-none items-center px-3 hover:text-accent">{item.label}</summary>
                <div className="absolute left-0 top-full w-72 bg-surface p-2">
                  {[{ slug: "", name: "Everything" }, ...categories].map((category) => (
                    <a key={category.slug} href={`/shop${category.slug && `/${category.slug}`}`} className="flex min-h-11 items-center px-3 hover:bg-raised">{category.name}</a>
                  ))}
                </div>
              </details>
            ) : (
              <Link key={item.href} href={item.href} className="flex h-11 items-center px-3 hover:text-accent">{item.label}</Link>
            ),
          )}
        </nav>
        <div className="ml-auto flex items-center">
          <Link href="/search" className={iconLink} aria-label="Search"><Icon name="search" /></Link>
          <Link href="/account" className={iconLink} aria-label="Account"><Icon name="user" /></Link>
          <Suspense fallback={<Link href="/cart" className={iconLink} aria-label="Cart"><Icon name="cart" /></Link>}><CartLink /></Suspense>
          <details name="menu" className="lg:hidden">
            <summary className={`${iconLink} list-none`} aria-label="Menu"><Icon name="menu" /></summary>
            <nav aria-label="Menu" className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto bg-surface px-5 py-4 sm:px-8">
              {[...categories.map((category) => ({ label: category.name, href: `/shop/${category.slug}` })), ...navigation.header].map((item) => (
                <a key={item.href} href={item.href} className="flex min-h-12 items-center border-b border-line text-lg last:border-0">{item.label}</a>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
