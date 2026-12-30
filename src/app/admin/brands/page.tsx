import Link from "next/link";
import { adminPage, AdminTable, titled } from "@/components/admin/page";
import { db } from "@/lib/db";

export const metadata = titled("Brands");

export default adminPage("Brands", async () => {
  const brands = await db.brand.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });
  return <AdminTable columns={["Brand", "Products"]} empty="No brands yet." rows={brands.map((brand) => ({ id: brand.id, cells: [<Link key="n" href={`/admin/brands/${brand.id}`} className="text-link">{brand.name}</Link>, brand._count.products] }))} />;
}, { label: "Add brand", href: "/admin/brands/new" });
