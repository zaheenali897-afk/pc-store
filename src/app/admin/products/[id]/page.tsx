import Link from "next/link";
import { notFound } from "next/navigation";
import { saveProduct } from "@/app/actions/admin/catalog";
import { Editor } from "@/components/admin/editor";
import { adminPage, AdminTable, readId, RemoveButton, titled } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { productFields } from "@/lib/admin/fields";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = titled("Product");

const blank = { name: "", slug: "", categoryId: "", brandId: "", summary: "", description: "", specs: [], specSource: "", active: false, featured: false, seoTitle: "", seoDescription: "" };

export default adminPage("Product", async ({ params, searchParams }) => {
  const [id, { saved }] = [await readId(params), await searchParams];
  const [product, categories, brands, { store }, stockChanges] = await Promise.all([
    id ? db.product.findUnique({ where: { id }, include: { variants: { orderBy: { position: "asc" } }, images: { orderBy: { position: "asc" } } } }) : null,
    db.category.findMany({ orderBy: { position: "asc" } }),
    db.brand.findMany({ orderBy: { name: "asc" } }),
    getSettings(),
    id ? db.stockChange.findMany({ where: { variant: { productId: id } }, orderBy: { createdAt: "desc" }, take: 15, include: { variant: { select: { name: true } } } }) : [],
  ]);
  if (id && !product) notFound();
  const { variants = [], images = [], ...fields } = product ?? {};
  const value = {
    ...Object.fromEntries(Object.entries({ ...blank, ...fields }).filter(([key]) => key in blank)),
    variants: product ? variants.map(({ id, name, sku, price, compareAtPrice, stock }) => ({ id, name, sku, price, compareAtPrice, stock, stockWas: stock })) : [{ name: "Standard", sku: "", price: null, compareAtPrice: null, stock: 0 }],
    images: images.map(({ mediaId, variantId }) => ({ mediaId, sku: variants.find((variant) => variant.id === variantId)?.sku ?? "" })),
  };
  return (
    <>
      {saved && <p role="status" className="mb-6 text-good">Saved.</p>}
      {product && <p className="mb-6"><Link href={`/products/${product.slug}`} className="text-link">See it in the store</Link></p>}
      {brands.length === 0 && <p className="mb-6 bg-surface p-4">Add a <Link href="/admin/brands/new" className="text-link">brand</Link> first. Every product needs one.</p>}
      <Editor key={String(saved)} id={id} fields={productFields(categories, brands)} value={value} currency={store.currency} action={saveProduct} submit="Save product" />
      {product && (
        <>
          <section className="mt-12 max-w-3xl">
            <h2 className="mb-4 text-2xl">Stock history</h2>
            <AdminTable columns={["Option", "Change", "Reason", "When"]} empty="No changes yet." rows={stockChanges.map((change) => ({ id: change.id, cells: [change.variant.name, change.change > 0 ? `+${change.change}` : change.change, change.reason, formatDate(change.createdAt, true)] }))} />
          </section>
          <RemoveButton kind="products" id={id} what="product" />
        </>
      )}
    </>
  );
});
