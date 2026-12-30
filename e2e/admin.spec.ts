import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import { buy, expect, overflow, PASSWORD, register, test } from "./helpers";

/** The same maths as an authenticator app. */
function appCode(secret: string, step = 0) {
  const bits = [...secret.replace(/=+$/, "")].map((letter) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(letter).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + step));
  const hash = createHmac("sha1", key).update(counter).digest();
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

test.describe.configure({ mode: "serial" });
test.skip(({ isMobile }) => isMobile, "The admin flow changes shared data, so it runs once.");

test("staff runs the whole store, and nobody else can", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const mark = randomUUID().slice(0, 8);
  page.on("dialog", (dialog) => dialog.accept());

  const shopper = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `shopper-${mark}` } })).newPage();
  await register(shopper);

  // Admin access alone is not enough: two-step login has to be on.
  const email = await register(page);
  execFileSync("node", ["prisma/make-admin.ts", email]);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/account\/security/);
  await page.getByLabel("Your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Set up two-step login" }).click();
  const secret = await page.locator("code").textContent();
  await page.getByLabel("Code from your app").fill(appCode(secret!));
  await page.getByRole("button", { name: "Switch on" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();

  // Logging in again asks for the code.
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/:3000\/$/);
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Enter your code" })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/two-factor");
  await page.getByLabel("Code").fill(appCode(secret!, 1));
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Your orders" })).toBeVisible();

  // Category and brand, then a product with an uploaded picture.
  await page.goto("/admin/categories/new");
  await page.getByLabel("Name").fill(`Cases ${mark}`);
  await page.getByRole("button", { name: "Save category" }).click();
  await expect(page.getByRole("link", { name: `Cases ${mark}` })).toBeVisible();
  await page.goto("/admin/brands/new");
  await page.getByLabel("Name").fill(`Brand ${mark}`);
  await page.getByRole("button", { name: "Save brand" }).click();
  await expect(page.getByRole("link", { name: `Brand ${mark}` })).toBeVisible();

  await page.goto("/admin/products/new");
  await page.getByLabel("Name", { exact: true }).fill(`Test case ${mark}`);
  await page.getByLabel("Category").selectOption({ label: `Cases ${mark}` });
  await page.getByLabel("Brand").selectOption({ label: `Brand ${mark}` });
  await page.getByLabel("Show in the shop").check();
  await page.getByLabel("SKU", { exact: true }).fill(`CASE-${mark}`);
  await page.getByLabel("Price (USD)", { exact: true }).fill("abc");
  await page.getByLabel("In stock").fill("4");
  await page.getByRole("button", { name: "Save product" }).click();
  await expect(page.getByText("Enter an amount such as 49.90")).toBeVisible();
  await page.getByLabel("Price (USD)", { exact: true }).fill("120.50");
  await page.locator('input[type="file"][multiple]').setInputFiles(["prisma/demo/keyboard.webp", "prisma/demo/keyboard-angle.webp"]);
  await expect(page.getByAltText("Chosen picture")).toHaveCount(2);
  await page.getByRole("button", { name: "Save product" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();

  await shopper.goto(`/products/test-case-${mark}`);
  await expect(shopper.getByText("$120.50").first()).toBeVisible();
  await expect(shopper.getByRole("button", { name: "Show picture 2 of 2" })).toBeVisible();

  // Discount code, order, every step to delivery.
  await page.goto("/admin/coupons/new");
  await page.getByLabel("Code").fill(`SAVE-${mark}`);
  await page.getByLabel("Percentage off").fill("10");
  await page.getByRole("button", { name: "Save code" }).click();
  await expect(page.getByRole("link", { name: `SAVE-${mark.toUpperCase()}` })).toBeVisible();
  await shopper.getByRole("button", { name: "Add to Cart", exact: true }).click();
  await expect(shopper.getByText("Added to your cart.")).toBeVisible();
  await shopper.goto("/cart");
  await shopper.getByLabel("Discount code").fill(`save-${mark}`);
  await shopper.getByRole("button", { name: "Apply" }).click();
  await expect(shopper.getByTestId("total")).toHaveText("$108.45");
  await shopper.getByRole("button", { name: "Remove Test case" }).click();
  await expect(shopper.getByText("Your cart is empty.")).toBeVisible();
  const number = await buy(shopper, `test-case-${mark}`);

  await page.goto(`/admin/orders?q=${number}`);
  await page.getByRole("link", { name: String(number), exact: true }).click();
  await page.getByLabel("Delivery company").fill("Test Post");
  await page.getByLabel("Tracking number").fill("TRACK-1");
  await page.getByRole("button", { name: "Mark as sent" }).click();
  await expect(page.getByTestId("order-status")).toHaveText("Sent");
  await page.getByRole("button", { name: "Mark as delivered" }).click();
  await expect(page.getByTestId("order-status")).toHaveText("Delivered");
  await page.getByRole("button", { name: "Confirm that the money arrived" }).click();
  await expect(page.getByText("Cash on delivery, paid")).toBeVisible();
  await page.getByLabel("Amount (USD)").fill("20");
  await page.getByLabel("Reason").fill("Damaged box");
  await page.getByRole("button", { name: "Record refund" }).click();
  await expect(page.getByText("Cash on delivery, partly refunded")).toBeVisible();
  await shopper.goto(`/orders/${number}`);
  await expect(shopper.getByText("Tracking: Test Post TRACK-1")).toBeVisible();

  // A review stays hidden until staff publishes it, and its text cannot run as code.
  await shopper.goto(`/products/test-case-${mark}`);
  await shopper.getByLabel("Title").fill(`Solid ${mark}`);
  await shopper.getByLabel("Your review").fill("<img src=x onerror=alert(1)> Feels sturdy.");
  await shopper.getByRole("button", { name: "Send review" }).click();
  await expect(shopper.getByText("Your review is waiting to be checked.")).toBeVisible();
  await expect(shopper.getByRole("heading", { name: `Solid ${mark}` })).toBeHidden();
  await page.goto(`/admin/reviews?q=${mark}`);
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published", { exact: true }).last()).toBeVisible();
  await shopper.reload();
  await expect(shopper.getByRole("heading", { name: `Solid ${mark}` })).toBeVisible();
  await expect(shopper.getByText("<img src=x onerror=alert(1)>")).toBeVisible();

  // Content changes show up in the store.
  await page.goto("/admin/blog/new");
  await page.getByLabel("Title", { exact: true }).fill(`Article ${mark}`);
  await page.getByLabel("Article", { exact: true }).fill("## Inside\n\n<script>alert(1)</script> text");
  await page.getByLabel("Published").check();
  await page.getByRole("button", { name: "Save article" }).click();
  await expect(page.getByRole("link", { name: `Article ${mark}` })).toBeVisible();
  await shopper.goto(`/blog/article-${mark}`);
  await expect(shopper.getByRole("heading", { name: "Inside", exact: true })).toBeVisible();

  await page.goto("/admin/settings/navigation");
  const footer = page.getByLabel("Footer text");
  const original = await footer.inputValue();
  await footer.fill(`Footer ${mark}`);
  const [saved] = await Promise.all([page.waitForRequest((request) => request.method() === "POST" && Boolean(request.headers()["next-action"])), page.getByRole("button", { name: "Save settings" }).click()]);
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  await shopper.goto("/shop");
  await expect(shopper.getByText(`Footer ${mark}`)).toBeVisible();

  // The same request sent by a customer, by a stranger, or from another website changes nothing.
  const body = saved.postDataBuffer()!.toString("latin1").replaceAll(`Footer ${mark}`, `Broken ${mark}`);
  const headers = { "next-action": saved.headers()["next-action"], "content-type": saved.headers()["content-type"] };
  const send = (context = shopper.context(), extra = {}) => context.request.post("/admin/settings/navigation", { headers: { ...headers, origin: "http://localhost:3000", ...extra }, data: Buffer.from(body, "latin1"), maxRedirects: 0 });
  await send();
  await send(await browser.newContext({ baseURL: "http://localhost:3000" }));
  expect((await send(page.context(), { origin: "https://evil.example" })).status()).toBeGreaterThanOrEqual(400);
  await shopper.reload();
  await expect(shopper.getByText(`Footer ${mark}`)).toBeVisible();
  await footer.fill(original);
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();

  // Pictures: a disguised file is refused, a used picture stays, a replaced one follows.
  await page.goto("/admin/media", { waitUntil: "networkidle" });
  await page.locator('input[type="file"][multiple]').setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from("<svg onload=alert(1)>") });
  await expect(page.getByText("photo.png is not a picture we can read.")).toBeVisible();
  const card = page.locator("main li").filter({ hasText: "keyboard-angle" }).first();
  await card.getByText("Edit", { exact: true }).click();
  await card.getByRole("button", { name: "Delete picture" }).click();
  await expect(card.getByText("This picture is in use")).toBeVisible();
  await card.getByLabel("New file").setInputFiles("prisma/demo/ram.webp");
  await card.getByRole("button", { name: "Replace picture" }).click();
  await shopper.goto(`/products/test-case-${mark}`);
  await expect(shopper.getByRole("button", { name: "Show picture 2 of 2" }).locator("img")).toHaveJSProperty("complete", true);

  // Closing an account logs the person out for good.
  await page.goto("/admin/customers?q=shopper-");
  await expect(page.getByRole("table")).toBeVisible();
  await page.goto(`/admin/orders?q=${number}`);
  await page.getByRole("link", { name: String(number), exact: true }).click();
  await page.locator('a[href^="/admin/customers/"]').last().click();
  await page.getByRole("button", { name: "Close account" }).click();
  await expect(page.getByText("This account is closed.")).toBeVisible();
  await shopper.goto("/account");
  await expect(shopper).toHaveURL(/\/login$/);

  // Every admin page opens without errors and fits.
  for (const path of ["", "/orders", "/products", "/categories", "/brands", "/coupons", "/customers", "/reviews", "/subscribers", "/blog", "/media", "/outbox", "/activity", ...["store", "theme", "home", "promotions", "navigation", "pages", "shipping", "tax", "payments", "seo"].map((group) => `/settings/${group}`)]) {
    await page.goto(`/admin${path}`);
    await expect(page.getByText("Loading…")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await overflow(page), path).toBeLessThanOrEqual(0);
  }

  // Clean up what this test added.
  await page.goto(`/admin/products?q=${mark}`);
  await page.getByRole("link", { name: `Test case ${mark}` }).click();
  await page.getByRole("button", { name: "Delete this product" }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  for (const [kind, label, what] of [["categories", `Cases ${mark}`, "category"], ["brands", `Brand ${mark}`, "brand"], ["coupons", `SAVE-${mark.toUpperCase()}`, "code"], ["blog", `Article ${mark}`, "article"]]) {
    await page.goto(`/admin/${kind}`);
    await page.getByRole("link", { name: label }).click();
    await page.getByRole("button", { name: `Delete this ${what}` }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/${kind}$`));
  }
});
