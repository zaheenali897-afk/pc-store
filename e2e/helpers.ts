import { randomUUID } from "node:crypto";
import { test as base, expect, type Page } from "@playwright/test";

/** Every test acts as a visitor with its own address, and fails on any browser error. */
export const test = base.extend<{ watch: void }>({
  extraHTTPHeaders: async ({}, provide) => provide({ "x-forwarded-for": `test-${randomUUID()}` }),
  watch: [async ({ page }, provide) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && !message.text().includes("status of 404")) errors.push(message.text());
    });
    await provide();
    expect(errors).toEqual([]);
  }, { auto: true }],
});
export { expect };

export const PASSWORD = "a-long-test-password";

export async function register(page: Page) {
  const email = `shopper-${randomUUID()}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Name").fill("Test Shopper");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Your orders" })).toBeVisible();
  return email;
}

export async function buy(page: Page, product: string, email?: string) {
  await page.goto(`/products/${product}`);
  await page.getByRole("button", { name: "Buy now" }).click();
  await expect(page.getByRole("heading", { name: "Checkout", exact: true })).toBeVisible();
  if (email) await page.getByLabel("Email").fill(email);
  await page.getByLabel("Full name").fill("Test Shopper");
  await page.getByLabel("Phone").fill("+1 555 0100");
  await page.getByLabel("Address", { exact: true }).fill("1 Test Street");
  await page.getByLabel("City").fill("Springfield");
  await page.getByLabel("Cash on delivery").check();
  await page.getByRole("button", { name: /^Place order for/ }).click();
  await expect(page.getByTestId("order-status")).toHaveText("Being prepared");
  return Number(/\/orders\/(\d+)/.exec(page.url())![1]);
}

export const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
