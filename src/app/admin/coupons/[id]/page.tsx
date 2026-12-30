import { notFound } from "next/navigation";
import { saveCoupon } from "@/app/actions/admin/catalog";
import { Editor } from "@/components/admin/editor";
import { adminPage, readId, RemoveButton, titled } from "@/components/admin/page";
import { couponFields } from "@/lib/admin/fields";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata = titled("Discount code");

export default adminPage("Discount code", async ({ params }) => {
  const id = await readId(params);
  const [coupon, { store }] = await Promise.all([id ? db.coupon.findUnique({ where: { id } }) : null, getSettings()]);
  if (id && !coupon) notFound();
  const { code = "", kind = "PERCENT", value = null, minSubtotal = 0, startsAt = null, endsAt = null, maxUses = null, active = true } = coupon ?? {};
  const fields = { code, kind, percent: kind === "PERCENT" ? value : null, amount: kind === "AMOUNT" ? value : null, minSubtotal, startsAt: startsAt?.toISOString() ?? null, endsAt: endsAt?.toISOString() ?? null, maxUses, active };
  return <><Editor id={id} fields={couponFields} value={fields} currency={store.currency} action={saveCoupon} submit="Save code" />{id && <RemoveButton kind="coupons" id={id} what="code" />}</>;
});
