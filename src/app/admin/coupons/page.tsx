import Link from "next/link";
import { adminPage, AdminTable, titled } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export const metadata = titled("Discount codes");

export default adminPage("Discount codes", async () => {
  const [coupons, { store }] = await Promise.all([db.coupon.findMany({ orderBy: { code: "asc" } }), getSettings()]);
  return (
    <AdminTable
      columns={["Code", "Discount", "Used", "Ends", "Status"]}
      empty="No discount codes yet."
      rows={coupons.map((coupon) => ({
        id: coupon.id,
        cells: [<Link key="n" href={`/admin/coupons/${coupon.id}`} className="text-link">{coupon.code}</Link>, coupon.kind === "PERCENT" ? `${coupon.value}%` : formatMoney(coupon.value, store.currency), `${coupon.uses}${coupon.maxUses ? ` of ${coupon.maxUses}` : ""}`, coupon.endsAt ? formatDate(coupon.endsAt) : "Never", coupon.active ? "On" : "Off"],
      }))}
    />
  );
}, { label: "Add code", href: "/admin/coupons/new" });
