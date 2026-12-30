# Set up the store

## Environment values

Set these in `.env` on your computer and in the hosting provider's settings online. Never put them in git, chat or email.

| Name | Needed | What it is |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres address used by the website. On Neon, use the pooled one |
| `BETTER_AUTH_SECRET` | Yes | A random secret of 32 or more characters that protects logins. Create one with the command below |
| `DIRECT_DATABASE_URL` | On Neon | Postgres address without pooling, used for database changes |
| `BETTER_AUTH_URL` | Online | The store's address, such as `https://shop.example.com` |
| `RESEND_API_KEY`, `MAIL_FROM` | For email | Key from resend.com, and a sender such as `Store <orders@example.com>` on a domain you confirmed there |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | For cards | Keys from stripe.com |

```bash
openssl rand -base64 32
```

Use a different secret and database for the test site and the real one.

## Put it online with Vercel and Neon

1. Create a Neon project with two branches: one for tests and one for real data.
2. Import the repository in Vercel. The build command is already set: `vercel-build` updates the database, then builds.
3. Add the test values to *Preview* and the real values to *Production*. Check that your Vercel plan allows commercial use.
4. Open the store, register, and give yourself admin access. Run this on a computer whose `.env` points at that database:

```bash
npm run admin -- you@example.com
```

5. Log in, set up two-step login, and save the backup codes. After that, admins can add other admins under Customers.

Preview builds add the sample products by themselves. Production builds never do.

The store also runs on any server with Node 24: `npm ci`, `npm run db:deploy`, `npm run build`, `npm start`, behind a proxy that provides HTTPS and sets `X-Forwarded-For` itself. The attempt limits rely on that header.

## Email

Until Resend is connected, messages to customers are kept in the admin under *Unsent emails* and nobody receives them. Once it is connected, new customers must confirm their address before they can log in.

## Card payments

1. In Stripe, add a webhook to `https://YOUR-STORE/api/payments/webhook` with these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
2. Set both Stripe values, publish again, then switch on card payment in the admin under *Payments*.
3. Pay once with Stripe's test keys before you use the live ones.

An order becomes paid only when Stripe's signed message arrives with the right amount and currency. Refunds are sent from the Stripe dashboard and then recorded on the order in the admin.

## Make it a client's store

Everything below is in the admin, no code needed: name, logo and colours, currency, tax, delivery countries and prices, payment methods, homepage texts and scene order, promotions, menus, information pages, search engine texts, products, categories, brands, articles and pictures.

Each client gets a separate copy: their own repository, database, hosting project and secrets.

## Before you open

- [ ] Your own products are in, with real photos, and *Store* is switched from demo to live
- [ ] Sample products and the sample brand are deleted
- [ ] Delivery, returns, privacy, terms and contact pages are written and checked for your country
- [ ] Currency, tax and delivery prices are right
- [ ] Email and at least one payment method work. One real order was paid, delivered and refunded
- [ ] A backup was restored once as a test
- [ ] The store was opened on a real iPhone and a real Android phone
- [ ] *Let search engines list this site* is on

## Backup and recovery

The database holds everything, including pictures. The code is in git.

Neon keeps a short history. To go back, open the project in Neon, choose the branch and *Restore*, and pick a time before the problem. Look up how far back your plan reaches.

Also keep your own copy at least once a week, somewhere other than Neon. It contains customer data, so store it encrypted:

```bash
pg_dump "$DIRECT_DATABASE_URL" --format=custom --no-owner --file="store-$(date +%F).dump"
```

To recover, create an empty database, restore into it, check it, and then point `DATABASE_URL` at it:

```bash
pg_restore --no-owner --exit-on-error --dbname="$NEW_DATABASE_URL" store-2027-01-31.dump
```

If a release breaks the store, use *Instant Rollback* in Vercel. It brings back the old website but does not undo database changes.
