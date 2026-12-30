import Image from "next/image";
import Link from "next/link";
import { adminPage, AdminSearch, AdminTable, readList, titled } from "@/components/admin/page";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/site";

export const metadata = titled("Products");

export default adminPage("Products", async ({ searchParams }) => {
  const { q, page, skip, take } = await readList(searchParams);
  const contains = { contains: q, mode: "insensitive" as const };
  const where = q ? { OR: [{ name: contains }, { brand: { name: contains } }, { variants: { some: { sku: contains } } }] } : {};
  const [products, total, { store }] = await Promise.all([
    db.product.findMany({ where, skip, take, orderBy: { createdAt: "desc" }, include: { category: true, variants: { orderBy: { position: "asc" } }, images: { orderBy: { position: "asc" }, take: 1 } } }),
    db.product.count({ where }),
    getSettings(),
  ]);
  return (
    <>
      <AdminSearch q={q} label="Search by name, brand or SKU" />
      <AdminTable
        columns={["Picture", "Product", "Category", "Price", "Stock", "Status"]}
        empty={q ? "Nothing matches." : "No products yet. Add the first one."}
        {...{ total, page }}
        query={{ q }}
        rows={products.map((product) => ({
          id: product.id,
          cells: [
            product.images[0] ? <Image key="i" src={mediaUrl(product.images[0].mediaId)} alt="" width={64} height={48} className="h-12 w-16 object-contain" /> : "None",
            <Link key="n" href={`/admin/products/${product.id}`} className="text-link">{product.name}</Link>,
            product.category.name,
            product.variants[0] ? formatMoney(Math.min(...product.variants.map((variant) => variant.price)), store.currency) : "None",
            product.variants.reduce((sum, variant) => sum + variant.stock, 0),
            `${product.active ? "In the shop" : "Hidden"}${product.isDemo ? ", sample" : ""}`,
          ],
        }))}
      />
    </>
  );
}, { label: "Add product", href: "/admin/products/new" });
