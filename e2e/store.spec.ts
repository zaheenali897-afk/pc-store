import { buy, expect, overflow, register, test } from "./helpers";

test("the homepage has every section in order, fits the screen and sends safe headers", async ({ page }) => {
  const response = await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const order = await page.evaluate(() => [...document.querySelectorAll("[data-film]")].map((film) => film.getAttribute("data-film")));
  await expect(page.locator("[data-film=gpu]").getByRole("link", { name: "Shop Now" })).toBeVisible();
  expect(order).toEqual(["gpu", "cpu", "motherboard", "ram", "keyboard", "mouse"]);
  await expect(page.locator("[data-film=cpu]").getByRole("heading", { name: "The processor" })).toBeAttached();
  await expect(page.locator("[data-film=motherboard]").getByRole("heading", { name: "The motherboard" })).toBeAttached();
  await expect(page.locator("[data-film=ram]").getByRole("heading", { name: "The memory" })).toBeAttached();
  await expect(page.locator("[data-film=keyboard]").getByRole("heading", { name: "The mechanical keyboard" })).toBeAttached();
  await expect(page.locator("[data-film=mouse]").getByRole("heading", { name: "The gaming mouse" })).toBeAttached();
  await expect(page.getByRole("link", { name: "Keyboards" }).last()).toBeAttached();
  expect(await overflow(page)).toBeLessThanOrEqual(0);

  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("object-src 'none'");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("the homepage shows still pictures and never loads 3D", async ({ page }) => {
    const models: string[] = [];
    page.on("request", (request) => { if (request.url().endsWith(".glb")) models.push(request.url()); });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    expect(models).toEqual([]);
    await expect(page.locator("canvas")).toHaveCount(0);
  });
});

test("a homepage card puts one item in the cart, and a product with options asks first", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(6);
  await cards.filter({ hasText: "Desktop processor" }).getByRole("button", { name: "Add to Cart" }).click();
  await expect(page.getByText("Added to your cart.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  await cards.filter({ hasText: "Lightweight mouse" }).getByRole("link", { name: "Choose an option" }).click();
  await expect(page).toHaveURL(/\/products\/sample-lightweight-mouse/);
});

test("unknown pages, products, categories and articles give a real 404", async ({ page, request }) => {
  for (const path of ["/no-such-page", "/products/nope", "/shop/nope", "/blog/nope"]) expect((await request.get(path)).status(), path).toBe(404);
  await page.goto("/products/nope");
  await page.getByRole("link", { name: "Browse the shop" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Everything we sell" })).toBeVisible();
});

test("price, stock and name are in the page before any script runs", async ({ request }) => {
  const html = await (await request.get("/products/sample-lightweight-mouse")).text();
  for (const text of ["Lightweight mouse", "$79.00", "In stock"]) expect(html).toContain(text);
  expect((await request.get("/api/health")).status()).toBe(200);
});

test("search, filters and sorting work and keep their own address", async ({ page }) => {
  await page.goto("/search?q=mouse");
  await expect(page.getByRole("heading", { name: "Lightweight mouse" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Desktop processor" })).toBeHidden();

  await page.goto("/shop");
  await page.getByText("Filters", { exact: true }).click();
  await page.getByLabel("Highest price").fill("120");
  await page.getByLabel("Sort by").selectOption({ label: "Price, low to high" });
  await page.getByRole("button", { name: "Show products" }).click();
  await expect(page).toHaveURL(/max=120/);
  await expect(page.locator("article h3").first()).toHaveText("Lightweight mouse");
  await expect(page.locator("article")).toHaveCount(2);

  await page.goto("/search?q=%25%27%3B--");
  await expect(page.getByRole("heading", { name: "Nothing matches" })).toBeVisible();
});

test("a guest chooses an option, changes the cart, orders and tracks the order", async ({ page, browser }) => {
  await page.goto("/products/sample-compact-mechanical-keyboard");
  const picture = page.getByRole("button", { name: "Zoom in" }).locator("img");
  const before = await picture.getAttribute("src");
  await page.getByRole("button", { name: "Show picture 2 of 2" }).click();
  await expect(picture).not.toHaveAttribute("src", before!);

  await page.goto("/products/sample-lightweight-mouse");
  await page.getByText("Cyan light", { exact: true }).click();
  await expect(page.getByText("SKU DEMO-MOU-CYN")).toBeVisible();
  await page.getByLabel("Quantity").fill("2");
  await page.getByRole("button", { name: "Add to Cart", exact: true }).click();
  await expect(page.getByText("Added to your cart.")).toBeVisible();
  await page.getByRole("link", { name: "Cart, 2 items" }).click();

  await page.getByLabel("Quantity of Lightweight mouse").fill("1");
  await page.getByRole("button", { name: "Update" }).click();
  await expect(page.getByTestId("total")).toHaveText("$89.00");
  await page.getByLabel("Discount code").fill("NOT-A-CODE");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("This code is not valid.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Quantity of Lightweight mouse")).toHaveValue("1");
  await page.getByRole("button", { name: "Remove Lightweight mouse" }).click();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();

  const number = await buy(page, "sample-lightweight-mouse", "guest@example.com");
  await page.goto("/cart");
  await expect(page.getByText("Your cart is empty.")).toBeVisible();

  // Someone else who only knows the number learns nothing.
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(`/orders/${number}`);
  await expect(stranger.getByRole("heading", { name: "This page isn’t here" })).toBeVisible();
  await stranger.goto(`/orders/${number}?key=wrong`);
  await expect(stranger.getByRole("heading", { name: "This page isn’t here" })).toBeVisible();

  await page.goto("/track");
  await page.getByLabel("Order number").fill(String(number));
  await page.getByLabel("Email used for the order").fill("someone-else@example.com");
  await page.getByRole("button", { name: "Find my order" }).click();
  await expect(page.getByText("No order matches")).toBeVisible();
  await page.getByLabel("Email used for the order").fill("Guest@example.com");
  await page.getByRole("button", { name: "Find my order" }).click();
  await expect(page.getByRole("heading", { name: `Order ${number}` })).toBeVisible();
});

test("a customer has a wishlist, addresses and orders that others cannot see", async ({ page, browser }) => {
  await register(page);
  await page.goto("/products/sample-desktop-processor");
  await page.getByRole("button", { name: "Save to wishlist" }).click();
  await expect(page.getByRole("button", { name: "Remove from wishlist" })).toBeVisible();
  await expect(page.getByText("You can review this product once your order has been delivered.")).toBeVisible();
  await page.goto("/account/wishlist");
  await expect(page.getByRole("heading", { name: "Desktop processor" })).toBeVisible();

  await page.goto("/account/addresses");
  await page.getByLabel("Phone").fill("+1 555 0100");
  await page.getByLabel("Address", { exact: true }).fill("22 Saved Street");
  await page.getByLabel("City").fill("Springfield");
  await page.getByRole("button", { name: "Save address" }).click();
  await expect(page.getByText("Address saved.")).toBeVisible();

  const number = await buy(page, "sample-desktop-processor");
  await page.goto(`/orders/${number}`);
  await expect(page.getByRole("heading", { name: `Order ${number}` })).toBeVisible();

  const other = await (await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `other-${number}` } })).newPage();
  await register(other);
  await other.goto(`/orders/${number}`);
  await expect(other.getByRole("heading", { name: "This page isn’t here" })).toBeVisible();
  await other.goto("/account/addresses");
  await expect(other.getByRole("heading", { name: "Add an address" })).toBeVisible();
  await expect(other.getByText("22 Saved Street")).toBeHidden();
  await other.goto("/admin/orders");
  await expect(other).toHaveURL(/\/account$/);

  await page.goto("/account");
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/:3000\/$/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);
});

test("login stops after too many wrong passwords", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(`nobody-${Date.now()}@example.com`);
  for (let attempt = 0; attempt < 9; attempt++) {
    await page.getByLabel("Password").fill(`wrong-password-${attempt}`);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText(attempt < 8 ? "The email address or password is not correct." : "Too many attempts.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Log in" })).toBeEnabled();
  }
});

test("the newsletter form saves an address, and blog articles open", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Email").fill(`reader-${Date.now()}@example.com`);
  await page.getByRole("button", { name: /join|sign up|subscribe/i }).click();
  await expect(page.getByRole("status").filter({ hasText: /./ }).last()).toBeVisible();
  await page.goto("/blog?q=switches");
  await page.getByRole("link", { name: "How mechanical switches work" }).click();
  await expect(page.getByRole("heading", { name: "Three kinds of feel" })).toBeVisible();
});

test("shop pages fit the screen", async ({ page }) => {
  for (const path of ["/shop", "/shop/gaming-ram", "/products/sample-triple-fan-graphics-card", "/cart", "/blog", "/blog/how-mechanical-switches-work", "/login", "/track", "/info/delivery"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await overflow(page), path).toBeLessThanOrEqual(0);
  }
});
