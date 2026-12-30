import Link from "next/link";
import { adminPage, AdminTable } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { db } from "@/lib/db";
import { mailConfigured } from "@/lib/mail";
import { formatMoney } from "@/lib/money";
import { STATUS_LABEL, type OrderStatus } from "@/lib/order-rules";
import { paymentOptions } from "@/lib/orders";
import { getSettings } from "@/lib/settings";

const LOW_STOCK = 5;

export default adminPage("Overview", async () => {
  const settings = await getSettings();
  const { store } = settings;
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [toPrepare, unpaid, reviews, paid, refunds, lowStock, recent] = await Promise.all([
    db.order.count({ where: { status: "PROCESSING" } }),
    db.order.count({ where: { status: "PENDING" } }),
    db.review.count({ where: { status: "PENDING" } }),
    db.order.aggregate({ where: { createdAt: { gte: since }, currency: store.currency, paymentStatus: { not: "UNPAID" } }, _sum: { total: true }, _count: true }),
    db.refund.aggregate({ where: { order: { createdAt: { gte: since }, currency: store.currency } }, _sum: { amount: true } }),
    db.variant.findMany({ where: { stock: { lte: LOW_STOCK }, product: { active: true } }, orderBy: { stock: "asc" }, take: 8, include: { product: { select: { name: true } } } }),
    db.order.findMany({ orderBy: { number: "desc" }, take: 8 }),
  ]);
  const setup = [
    store.mode === "demo" && { text: "The store is in demo mode and shows sample products.", href: "/admin/settings/store" },
    !mailConfigured() && { text: "No email provider is connected. Messages to customers are kept in Unsent emails.", href: "/admin/outbox" },
    paymentOptions(settings).length === 0 && { text: "No payment method is switched on.", href: "/admin/settings/payments" },
    settings.pages.items.some((page) => !page.body) && { text: "Some information pages are still empty.", href: "/admin/settings/pages" },
    !settings.seo.indexing && { text: "Search engines are asked not to list the site.", href: "/admin/settings/seo" },
  ].filter((item) => item !== false);
  const facts = [
    { label: "Orders to prepare", value: toPrepare, href: "/admin/orders?status=PROCESSING" },
    { label: "Waiting for payment", value: unpaid, href: "/admin/orders?status=PENDING" },
    { label: "Reviews to check", value: reviews, href: "/admin/reviews" },
  ];

  return (
    <div className="space-y-12">
      {setup.length > 0 && (
        <section className="bg-surface p-6">
          <h2 className="text-xl">Before you open</h2>
          <ul className="mt-3">{setup.map((item) => <li key={item.href}><Link href={item.href} className="flex min-h-11 items-center text-link">{item.text}</Link></li>)}</ul>
        </section>
      )}
      <section aria-label="Today">
        <p className="text-lg">Paid in the last 30 days: <strong>{formatMoney((paid._sum.total ?? 0) - (refunds._sum.amount ?? 0), store.currency)}</strong> after refunds, from {paid._count} {paid._count === 1 ? "order" : "orders"}.</p>
        <ul className="mt-4 flex flex-wrap gap-x-10 gap-y-2">{facts.map((fact) => <li key={fact.label}><Link href={fact.href} className="flex min-h-11 items-center gap-2 hover:text-accent">{fact.label}<strong className="text-xl">{fact.value}</strong></Link></li>)}</ul>
      </section>
      <section>
        <h2 className="mb-4 text-2xl">Latest orders</h2>
        <AdminTable columns={["Order", "Status", "Total", "Placed"]} empty="No orders yet." rows={recent.map((order) => ({ id: order.id, cells: [<Link key="n" href={`/admin/orders/${order.id}`} className="text-link">{order.number}</Link>, STATUS_LABEL[order.status as OrderStatus], formatMoney(order.total, order.currency), formatDate(order.createdAt, true)] }))} />
      </section>
      <section>
        <h2 className="mb-4 text-2xl">Low stock</h2>
        <AdminTable columns={["Product", "Option", "Left"]} empty={`Everything has more than ${LOW_STOCK} left.`} rows={lowStock.map((variant) => ({ id: variant.id, cells: [<Link key="n" href={`/admin/products/${variant.productId}`} className="text-link">{variant.product.name}</Link>, variant.name, variant.stock] }))} />
      </section>
    </div>
  );
});
