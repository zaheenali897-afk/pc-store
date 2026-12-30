import Link from "next/link";
import { adminPage, AdminSearch, AdminTable, readList, titled } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUSES, PAYMENT_LABEL, STATUS_LABEL, type OrderStatus } from "@/lib/order-rules";

export const metadata = titled("Orders");

export default adminPage("Orders", async ({ searchParams }) => {
  const { q, status, page, skip, take } = await readList(searchParams);
  const where = {
    ...(status && { status }),
    ...(q && { OR: [{ email: { contains: q, mode: "insensitive" as const } }, ...(/^\d{1,9}$/.test(q) ? [{ number: Number(q) }] : [])] }),
  };
  const [orders, total] = await Promise.all([db.order.findMany({ where, skip, take, orderBy: { number: "desc" } }), db.order.count({ where })]);
  return (
    <>
      <AdminSearch q={q} label="Search by number or email" status={status} options={ORDER_STATUSES.map((value) => ({ value, label: STATUS_LABEL[value] }))} />
      <AdminTable
        columns={["Order", "Customer", "Status", "Payment", "Total", "Placed"]}
        empty="No orders here."
        {...{ total, page }}
        query={{ q, status }}
        rows={orders.map((order) => ({
          id: order.id,
          cells: [<Link key="n" href={`/admin/orders/${order.id}`} className="text-link">{order.number}</Link>, order.email, STATUS_LABEL[order.status as OrderStatus], PAYMENT_LABEL[order.paymentStatus], formatMoney(order.total, order.currency), formatDate(order.createdAt, true)],
        }))}
      />
    </>
  );
});
