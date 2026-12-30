import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/product-card";
import { getCategories, listingSchema, listProducts, PAGE_SIZE, SORTS, type Listing } from "@/lib/catalog";
import { currencyDigits } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/site";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pageLink(filters: Listing, page: number) {
  const query = new URLSearchParams(filters.brand.map((brand) => ["brand", brand]));
  for (const key of ["q", "min", "max", "stock"] as const) if (filters[key] !== undefined && filters[key] !== "") query.set(key, String(filters[key]));
  if (filters.sort !== "newest") query.set("sort", filters.sort);
  if (page > 1) query.set("page", String(page));
  return `?${query}`;
}

export function ListingFallback() {
  return <div className="wrap-page min-h-svh py-14" role="status"><p className="text-muted">Loading products…</p></div>;
}

/** Shop, category and search pages. The filters are a plain form, so every result has its own address. */
export async function ProductListing({ category: params, searchParams, search = false }: { category?: Promise<{ category: string }>; searchParams: SearchParams; search?: boolean }) {
  const slug = (await params)?.category;
  const [query, { store }, categories] = await Promise.all([searchParams, getSettings(), getCategories()]);
  const category = categories.find((item) => item.slug === slug);
  if (slug && !category) notFound();

  const filters = listingSchema.parse(query);
  const { products, total, brands } = await listProducts(filters, slug, 10 ** currencyDigits(store.currency));
  const pages = Math.ceil(total / PAGE_SIZE);
  const filtered = filters.brand.length > 0 || filters.min !== undefined || filters.max !== undefined || filters.stock !== undefined;
  const title = search ? (filters.q ? `Results for “${filters.q}”` : "Search") : (category?.name ?? "Everything we sell");
  const field = "field mt-2";

  return (
    <div className="wrap-page py-12 sm:py-16">
      <h1 className="text-4xl sm:text-6xl">{title}</h1>
      {category?.description && <p className="mt-4 max-w-prose text-muted">{category.description}</p>}
      <nav aria-label="Categories" className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 py-1 sm:-mx-8 sm:gap-3 sm:px-8 xl:mx-0 xl:grid xl:grid-cols-7 xl:px-0">
        {[{ slug: "", name: "Everything", imageId: null }, ...categories].map((item) => {
          const current = !search && item.slug === (slug ?? "");
          return (
            <Link key={item.slug} href={`/shop${item.slug && `/${item.slug}`}`} aria-current={current ? "page" : undefined} className={`studio group relative flex w-36 shrink-0 flex-col text-sm font-semibold outline-1 -outline-offset-1 hover:outline-accent xl:w-auto ${current ? "outline-2 outline-accent" : "outline-line"}`}>
              <span className="relative block aspect-4/3 overflow-hidden">
                {item.imageId && <Image src={mediaUrl(item.imageId)} alt="" fill sizes="11rem" className="object-contain transition-transform duration-500 group-hover:scale-106" />}
                {!item.imageId && !item.slug && <span aria-hidden="true" className="absolute left-3 top-2 text-3xl font-bold [font-stretch:120%]">All</span>}
              </span>
              <span className="px-3 py-2">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-10 grid gap-10 lg:grid-cols-[17rem_1fr]">
        <form className="panel p-5 sm:p-6 grid grid-cols-2 items-end gap-4 self-start lg:sticky lg:top-24 lg:grid-cols-1 lg:gap-6">
          {/* Phones have the search icon in the header instead. */}
          <div className={search ? "col-span-2 lg:col-span-1" : "hidden lg:block"}>
            <label htmlFor="q" className="text-sm font-medium">Search</label>
            <input id="q" name="q" type="search" defaultValue={filters.q} autoFocus={search && !filters.q} className={field} />
          </div>
          <div>
            <label htmlFor="sort" className="text-sm font-medium">Sort by</label>
            <select id="sort" name="sort" defaultValue={filters.sort} className={field}>
              {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <details open={filtered} className="order-last col-span-2 lg:order-none lg:col-span-1">
            <summary className="py-2.5 font-medium">Filters</summary>
            <div className="space-y-5 pt-2">
              <fieldset className="grid grid-cols-2 gap-3">
                <legend className="text-sm font-medium">Price in {store.currency}</legend>
                <input aria-label="Lowest price" name="min" type="number" min={0} placeholder="From" defaultValue={filters.min} className={field} />
                <input aria-label="Highest price" name="max" type="number" min={0} placeholder="To" defaultValue={filters.max} className={field} />
              </fieldset>
              {brands.length > 0 && (
                <fieldset>
                  <legend className="text-sm font-medium">Brand</legend>
                  {brands.map((brand) => (
                    <label key={brand.slug} className="flex min-h-11 items-center gap-3">
                      <input type="checkbox" name="brand" value={brand.slug} defaultChecked={filters.brand.includes(brand.slug)} className="size-5 accent-primary" />
                      {brand.name}
                    </label>
                  ))}
                </fieldset>
              )}
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" name="stock" value="1" defaultChecked={filters.stock === "1"} className="size-5 accent-primary" />
                In stock only
              </label>
            </div>
          </details>
          <button type="submit" className="button-primary w-full px-3">Show products</button>
        </form>

        <section aria-label="Products">
          <p className="mb-8 text-muted" role="status">{total} {total === 1 ? "product" : "products"}</p>
          {products.length > 0 ? (
            <ProductGrid products={products} currency={store.currency} />
          ) : (
            <div className="panel">
              <h2 className="text-2xl">Nothing matches</h2>
              <p className="mt-3 text-muted">{filtered || filters.q ? "Try fewer filters or a shorter search." : "Products will appear here as soon as they are added."}</p>
              {(filtered || filters.q) && <Link href="/shop" className="button-quiet mt-6">See everything</Link>}
            </div>
          )}
          {pages > 1 && (
            <nav aria-label="Pages" className="mt-14 flex items-center gap-4">
              {filters.page > 1 && <Link href={pageLink(filters, filters.page - 1)} className="button-quiet">Previous</Link>}
              <p>Page {filters.page} of {pages}</p>
              {filters.page < pages && <Link href={pageLink(filters, filters.page + 1)} className="button-quiet">Next</Link>}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
