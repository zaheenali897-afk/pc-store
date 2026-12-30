import Link from "next/link";
import { adminPage, AdminTable, titled } from "@/components/admin/page";
import { db } from "@/lib/db";

export const metadata = titled("Categories");

export default adminPage("Categories", async () => {
  const categories = await db.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: true } } } });
  return <AdminTable columns={["Category", "Address", "Products"]} empty="No categories yet." rows={categories.map((category) => ({ id: category.id, cells: [<Link key="n" href={`/admin/categories/${category.id}`} className="text-link">{category.name}</Link>, `/shop/${category.slug}`, category._count.products] }))} />;
}, { label: "Add category", href: "/admin/categories/new" });
