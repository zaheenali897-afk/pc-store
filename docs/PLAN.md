# Website plan

**Status: approved by the owner on 30 December 2026.** Step 1 is in progress. Each later step needs its own go-ahead.

## The aim

A store where someone can find a gaming PC part, know whether it fits the rest of their PC, and buy it safely from a phone or a computer. Three things matter most, in this order:

1. Buying works every time, with correct prices and stock.
2. The compatibility check can be trusted. When it does not know, it says so.
3. It looks memorable, with 3D that never slows down shopping.

## Decisions needed from the owner

Work can start with the defaults. The last column says when the real answer is needed.

| Decision | Default until then | Needed before |
|---|---|---|
| Store name | "PC store" | Step 2 (design) |
| Look | Three directions to choose from, shown as pictures | Step 2 (design) |
| Country and currency | One country, one currency, English only | Step 4 (checkout) |
| Payment provider | Test payments only | Step 4 (checkout) |
| Cash on delivery | Built only if wanted | Step 4 (checkout) |
| Delivery areas, prices and times | One flat test rate | Step 4 (checkout) |
| Tax rules | None applied, clearly marked as test | Step 4 (checkout) |
| Real products, prices, stock, photos | Sample products marked "Sample", which cannot go live | Step 7 (launch) |
| Return, warranty, privacy and terms text | Empty pages marked "Draft" | Step 7 (launch) |
| Email sender and web address | Emails are shown in a test inbox only | Step 7 (launch) |

## What customers get in version 1

| Page | What it does |
|---|---|
| Home | Main 3D scene or still image, categories, featured products chosen by the owner |
| Category | Filters that suit each part type (socket, RAM type, wattage), sorting, page numbers |
| Search | Finds products by name, brand and model number |
| Product | Photos, price, real stock state, specifications with their source, "does it fit my build?" |
| PC builder | Pick parts one by one, see problems and unknowns, add the whole build to the cart |
| Cart | Change amounts, apply a coupon, see changes in price or stock |
| Checkout | Works without an account: address, delivery, payment, review |
| Order page | Status and items. Guests open it from a private link in their email |
| Account | Orders, addresses, saved builds, password |
| Reviews | Only from customers who bought the item. Hidden until there are real ones |
| Information | Delivery, returns, warranty, privacy, terms, contact |

## What the owner gets

An admin area that needs two-step login:

- Add and edit products, photos, prices and specifications. Import many products from a CSV file.
- Correct stock, with a reason saved each time.
- See orders, move them to the next allowed step, add tracking numbers, record refunds.
- Create coupons, and approve or hide reviews.
- See a history of who changed what.

## Not in version 1

Mobile app, several currencies or languages, chat, wishlist, loyalty points, used parts, finished PCs built to order, 3D models of every product, and benchmark or frame-rate estimates. Each can be added later.

## How the important parts work

**Prices.** Whole numbers in the smallest currency unit. The browser sends only product IDs, amounts, a coupon code and a delivery choice. The server works out the rest, and does it again when the order is placed. If the total changed, the customer sees the new one and must agree to it.

**Stock.** Placing an order reserves stock inside one database transaction. The update succeeds only if enough is left, so two people cannot buy the last item. An unpaid card order gives its stock back after 30 minutes.

**Orders.** Allowed steps:

```
waiting for payment -> paid -> packing -> sent -> delivered
waiting for payment -> cancelled or expired
paid or packing     -> cancelled, with a refund
delivered           -> returned, with a refund
```

With cash on delivery, the order goes straight to packing and is marked paid only when the cash is received. Each order keeps its own copy of names, prices and tax.

**Payments.** Card details go only to the provider. An order becomes paid only after a verified message from the provider. Each message ID is saved once, so repeats do nothing. If payment arrives after the reservation ended, the server tries to reserve again. If the stock is gone, it refunds the order and tells the customer.

**Compatibility.** Each check gives one of three answers: fits, does not fit, or not known.

| Check | Compares |
|---|---|
| CPU and motherboard | Socket, chipset, lowest BIOS version needed |
| RAM and motherboard | Type, number of sticks, total size |
| Graphics card and case | Card length and thickness against free space |
| Cooler and case | Height, or radiator size and position |
| Cooler and CPU | Socket mount |
| Motherboard and case | Board size |
| Power supply | Wattage with spare room, and the connectors the parts need |

Any missing number gives "not known". The page names the missing fact. A build that does not fit can still be bought after a clear warning, because the customer may own other parts.

## Design and 3D

- First, three different directions as pictures for the home and product pages, on phone and desktop. The owner picks one before pages are built.
- One main 3D scene: a gaming PC that comes apart as the visitor scrolls, showing each part category. It is an original model with no brand logos, made in Blender.
- A still image appears first, and stays for slow phones, reduced motion and no WebGL. The 3D loads after the page can be used.
- Products use real photos. Cart, checkout and account pages have no 3D and very little motion.
- Text contrast, keyboard use and screen-reader labels are checked on every page.

## Technology

| Part | Choice | Note |
|---|---|---|
| Website | Next.js 16, React 19, TypeScript 6.0, Tailwind 4 | TypeScript 7 is held back because the lint tools do not support it yet |
| Database | A new Neon Postgres project, Prisma 7.10 | Prisma 8 is held back because Better Auth does not support it yet |
| Login | Better Auth | Secure cookies, attempt limits kept in the database |
| Photos | A new Supabase project, storage only | Uploads allowed only from the admin area |
| 3D and motion | React Three Fiber, Drei, GSAP, Lenis | Not loaded on checkout pages |
| Tests | Vitest and Playwright | Run on every change |
| Hosting | A new Vercel project | A separate test site and test database. Check which Vercel plan allows a business site |

Nothing is shared with the owner's other projects. Versions will be checked again on the day of installation, and dependencies will be audited.

**Main data groups:** users and roles · categories, brands, products, photos · specifications with source links · stock and stock changes · carts · orders, order items, status history · payments, provider messages, refunds · coupons and uses · addresses · saved builds · reviews · admin history.

## Build steps

Each step ends with something the owner can open and try. The next step starts after the owner says so.

| Step | Result | Finished when |
|---|---|---|
| 1. Base | Empty site online on a private test address, database, automatic checks | A change is checked and appears on the test site |
| 2. Design | Three directions, one chosen, then colours, type and basic parts | Owner has chosen. Contrast and keyboard checks pass |
| 3. Products | Categories, search, product pages, login, product admin, CSV import | Owner can add a product and find it on the site |
| 4. Buying | Cart, checkout, test payments, orders, order admin, emails | Two buyers cannot get the last item. Repeated, late and fake payment messages are handled. A changed browser price has no effect |
| 5. Compatibility | Fit checks and PC builder, saved builds | Every check has tests for fits, does not fit and not known |
| 6. 3D and finish | Main scene, motion, reviews, information pages, search-engine data | Each GLB is under 1 MB, and the home page loads in 2.5 seconds on a mid-range phone setting |
| 7. Launch | Real products, real payments, security review, backups | See the launch list |

## Launch list

- [ ] All sample products and draft text are gone
- [ ] One real order paid, delivered and refunded by the owner
- [ ] Access tests: customers cannot open other customers' orders, or the admin area
- [ ] Security review and dependency audit done, with serious problems fixed
- [ ] Database backup restored once as a test
- [ ] Error alerts reach the owner
- [ ] Policies checked by someone who knows local law
- [ ] Tested on a real iPhone and a real Android phone

## Main risks

| Risk | What we do |
|---|---|
| Wrong specifications make the fit check wrong | Take them from the manufacturer, save the source link, and show "not known" when unsure |
| Entering product data takes a lot of time | Start with a small range, and use CSV import |
| The payment provider needs business papers and approval | Choose it early, and build with test payments meanwhile |
| 3D makes the site slow | It loads last, has a size limit, and can be switched off without breaking a page |
| This repository is public | No secrets, customer data or supplier prices here. Making it private is recommended before building |

## What approval means

Approving this plan starts **step 1 only**. It creates a new Neon project and a new Vercel project for this store. Any cost is confirmed with the owner first.
