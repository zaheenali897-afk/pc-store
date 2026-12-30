import Link from "next/link";
import { Suspense } from "react";
import { formatDate } from "@/components/order-view";
import { Thumb } from "@/components/thumb";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { STATUS_LABEL, type OrderStatus } from "@/lib/order-rules";
import { requireUser } from "@/lib/session";

async function Orders() {
  const user = await requireUser();
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { number: "desc" }, take: 100, include: { items: { select: { name: true, mediaId: true } } } });
  return (
    <>
      {user.role === "admin" && <p className="mt-5"><Link href="/admin" className="button-primary">Open the admin</Link></p>}
      {orders.length === 0 ? (
        <><p className="mt-5 text-muted">You have no orders yet.</p><Link href="/shop" className="button-quiet mt-6">Browse the shop</Link></>
      ) : (
        <ul className="mt-8 space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link href={`/orders/${order.number}`} className="panel flex flex-wrap items-center gap-x-5 gap-y-3 p-4 hover:bg-raised sm:p-5">
                <Thumb id={order.items[0]?.mediaId} />
                <span className="min-w-40 flex-1"><span className="text-lg font-semibold">Order {order.number}</span><span className="block text-sm text-muted">{order.items.map((item) => item.name).join(", ")}</span></span>
                <span className="sm:text-right"><span>{STATUS_LABEL[order.status as OrderStatus]}, {formatMoney(order.total, order.currency)}</span><span className="block text-sm text-muted">{formatDate(order.createdAt)}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AccountPage() {
  return <><h1 className="text-4xl sm:text-5xl">Your orders</h1><Suspense fallback={<p className="mt-5 text-muted" role="status">Loading…</p>}><Orders /></Suspense></>;
}
