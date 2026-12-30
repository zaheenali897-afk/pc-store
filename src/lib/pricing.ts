export type Line = { price: number; quantity: number };
export type CouponRule = {
  kind: string;
  value: number;
  minSubtotal: number;
  startsAt: Date | null;
  endsAt: Date | null;
  maxUses: number | null;
  uses: number;
  active: boolean;
};
export type ShippingRule = { price: number; freeFrom: number };
export type TaxRule = { ratePercent: number; included: boolean; onShipping: boolean };

export function couponProblem(coupon: CouponRule | null, subtotal: number, now: Date): string | null {
  if (!coupon || !coupon.active) return "This code is not valid.";
  if (coupon.startsAt && coupon.startsAt > now) return "This code is not active yet.";
  if (coupon.endsAt && coupon.endsAt <= now) return "This code has expired.";
  if (coupon.maxUses !== null && coupon.uses >= coupon.maxUses) return "This code has been used up.";
  if (subtotal < coupon.minSubtotal) return "Your order is below the minimum for this code.";
  return null;
}

/** Splits an amount over the lines so that the parts add up exactly. */
function allocate(amount: number, weights: number[]) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let left = amount;
  let weightLeft = total;
  return weights.map((weight) => {
    const part = weightLeft === 0 ? 0 : Math.round((left * weight) / weightLeft);
    left -= part;
    weightLeft -= weight;
    return part;
  });
}

function taxOn(amount: number, { ratePercent, included }: TaxRule) {
  const rate = Math.round(ratePercent * 1000);
  return included ? Math.round((amount * rate) / (100_000 + rate)) : Math.round((amount * rate) / 100_000);
}

export function orderTotals(lines: Line[], coupon: CouponRule | null, shippingRule: ShippingRule | null, taxRule: TaxRule) {
  const lineTotals = lines.map((line) => line.price * line.quantity);
  const subtotal = lineTotals.reduce((sum, value) => sum + value, 0);
  const wanted = !coupon ? 0 : coupon.kind === "PERCENT" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  const discount = Math.min(wanted, subtotal);
  const goods = subtotal - discount;
  const free = shippingRule !== null && shippingRule.freeFrom > 0 && goods >= shippingRule.freeFrom;
  const shipping = shippingRule === null || free ? 0 : shippingRule.price;
  const discounts = allocate(discount, lineTotals);
  const lineTaxes = lineTotals.map((value, index) => taxOn(value - discounts[index], taxRule));
  const tax = lineTaxes.reduce((sum, value) => sum + value, 0) + (taxRule.onShipping ? taxOn(shipping, taxRule) : 0);
  return { subtotal, discount, shipping, tax, lineTaxes, total: goods + shipping + (taxRule.included ? 0 : tax) };
}
