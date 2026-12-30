import { createHmac } from "node:crypto";
import { describe, expect, test } from "vitest";
import { formatMoney, moneyInput, parseMoney } from "@/lib/money";
import { nextStatuses } from "@/lib/order-rules";
import { couponProblem, orderTotals, type CouponRule } from "@/lib/pricing";
import { validSignature } from "@/lib/stripe";

const noTax = { ratePercent: 0, included: false, onShipping: false };
const coupon = (rule: Partial<CouponRule> = {}): CouponRule => ({ kind: "PERCENT", value: 10, minSubtotal: 0, startsAt: null, endsAt: null, maxUses: null, uses: 0, active: true, ...rule });

test("money is read and shown without rounding mistakes", () => {
  expect(parseMoney("49.90", "USD")).toBe(4990);
  expect(parseMoney("0.07", "USD")).toBe(7);
  expect(parseMoney("1200", "JPY")).toBe(1200);
  for (const bad of ["", "-1", "1.234", "1,50", "1e3", "12.5 USD"]) expect(parseMoney(bad, "USD")).toBeNull();
  expect(parseMoney("1.5", "JPY")).toBeNull();
  expect(moneyInput(4990, "USD")).toBe("49.90");
  expect(formatMoney(4990, "USD")).toBe("$49.90");
});

describe("order totals", () => {
  test("adds items and delivery", () => {
    expect(orderTotals([{ price: 1999, quantity: 3 }, { price: 500, quantity: 1 }], null, { price: 700, freeFrom: 0 }, noTax)).toMatchObject({ subtotal: 6497, discount: 0, shipping: 700, tax: 0, total: 7197 });
  });
  test("a discount never goes below zero and can unlock or lose free delivery", () => {
    expect(orderTotals([{ price: 1000, quantity: 1 }], coupon({ kind: "AMOUNT", value: 5000 }), { price: 300, freeFrom: 0 }, noTax)).toMatchObject({ discount: 1000, total: 300 });
    const rule = { price: 300, freeFrom: 1000 };
    expect(orderTotals([{ price: 1000, quantity: 1 }], null, rule, noTax).shipping).toBe(0);
    expect(orderTotals([{ price: 1000, quantity: 1 }], coupon(), rule, noTax).shipping).toBe(300);
  });
  test("tax is added on top, or shown as part of the price", () => {
    expect(orderTotals([{ price: 1000, quantity: 1 }], null, { price: 500, freeFrom: 0 }, { ratePercent: 20, included: false, onShipping: true })).toMatchObject({ tax: 300, total: 1800 });
    expect(orderTotals([{ price: 1200, quantity: 1 }], null, null, { ratePercent: 20, included: true, onShipping: false })).toMatchObject({ tax: 200, total: 1200 });
  });
  test("tax on each line always adds up to the tax of the order", () => {
    const lines = [{ price: 333, quantity: 1 }, { price: 333, quantity: 2 }, { price: 1, quantity: 7 }];
    const totals = orderTotals(lines, coupon({ value: 33 }), null, { ratePercent: 7.7, included: false, onShipping: false });
    expect(totals.lineTaxes.reduce((sum, tax) => sum + tax, 0)).toBe(totals.tax);
    expect(totals.total).toBe(totals.subtotal - totals.discount + totals.tax);
  });
});

test("discount codes are refused for the right reasons", () => {
  const now = new Date("2030-01-10");
  expect(couponProblem(coupon(), 100, now)).toBeNull();
  for (const bad of [null, coupon({ active: false }), coupon({ startsAt: new Date("2030-02-01") }), coupon({ endsAt: now }), coupon({ maxUses: 2, uses: 2 }), coupon({ minSubtotal: 101 })]) {
    expect(couponProblem(bad, 100, now)).not.toBeNull();
  }
});

test("orders move only through allowed steps", () => {
  const order = (status: string, paymentMethod = "COD", paymentStatus = "UNPAID") => nextStatuses({ status, paymentMethod, paymentStatus });
  expect(order("PENDING", "BANK")).toEqual(["CANCELLED"]);
  expect(order("PENDING", "ONLINE", "PAID")).toContain("PROCESSING");
  expect(order("PROCESSING")).toEqual(["SHIPPED", "CANCELLED"]);
  expect(order("DELIVERED")).toEqual(["RETURNED"]);
  expect(order("CANCELLED")).toEqual([]);
});

test("only recent, correctly signed payment messages are accepted", () => {
  const [body, secret, now] = ['{"id":"evt_1"}', "whsec_test", 1_900_000_000_000];
  const sign = (time: number, key = secret, text = body) => `t=${time},v1=${createHmac("sha256", key).update(`${time}.${text}`).digest("hex")}`;
  const time = now / 1000;
  expect(validSignature(body, sign(time), secret, now)).toBe(true);
  expect(validSignature(body, `${sign(time, "old")},${sign(time).split(",")[1]}`, secret, now)).toBe(true);
  expect(validSignature(body, sign(time, "wrong"), secret, now)).toBe(false);
  expect(validSignature(`${body} `, sign(time), secret, now)).toBe(false);
  expect(validSignature(body, sign(time - 301), secret, now)).toBe(false);
  for (const bad of [null, "", "t=abc,v1=00", `t=${time}`, `t=${time},v1=`]) expect(validSignature(body, bad, secret, now)).toBe(false);
});
