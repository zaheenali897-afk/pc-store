import Link from "next/link";
import { adminPage, AdminSearch, AdminTable, readList, titled } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { db } from "@/lib/db";

export const metadata = titled("Customers");

export default adminPage("Customers", async ({ searchParams }) => {
  const { q, page, skip, take } = await readList(searchParams);
  const contains = { contains: q, mode: "insensitive" as const };
  const where = q ? { OR: [{ name: contains }, { email: contains }] } : {};
  const [users, total] = await Promise.all([db.user.findMany({ where, skip, take, orderBy: { createdAt: "desc" }, include: { _count: { select: { orders: true } } } }), db.user.count({ where })]);
  return (
    <>
      <AdminSearch q={q} label="Search by name or email" />
      <AdminTable columns={["Name", "Email", "Orders", "Access", "Joined"]} empty="Nobody here." {...{ total, page }} query={{ q }} rows={users.map((user) => ({ id: user.id, cells: [<Link key="n" href={`/admin/customers/${user.id}`} className="text-link">{user.name}</Link>, user.email, user._count.orders, user.disabled ? "Closed" : user.role === "admin" ? "Admin" : "Customer", formatDate(user.createdAt)] }))} />
    </>
  );
});
