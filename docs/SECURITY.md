# Security

## What protects the store

| Area | How |
|---|---|
| Permissions | Checked on the server in every admin page and every action. Customers' orders, addresses and reviews are always looked up together with their own ID |
| Admins | Two-step login is required. Without it, the admin does not open. Changes are listed under *Activity* |
| Passwords | At least 10 characters, stored only as scrypt hashes. A reset or change logs out other devices |
| Sessions | Secure, HTTP-only cookies for 7 days. Closing an account ends its sessions at once |
| Too many attempts | Login, two-step codes, registration, password reset, checkout, coupons, order tracking and the newsletter are limited. Counts are kept in the database |
| Requests from other websites | Next.js refuses actions from another origin, and cookies are `SameSite=Lax`. No cross-origin access is allowed |
| Input | Every form is checked again on the server with Zod. Database queries are parameterised |
| Injected code | React escapes all text. Articles are Markdown with raw HTML ignored. A Content Security Policy blocks scripts, frames and forms to other sites |
| Uploads | Admins only, 4 MB. Each file is decoded and rebuilt as WebP, so hidden content and files that are not pictures are dropped |
| Prices and stock | The browser never decides an amount. Stock is taken inside a database transaction, and database rules refuse negative values |
| Payments | Card details go only to Stripe. Messages need a valid signature that is less than five minutes old. Repeats do nothing |
| Private order links | A 24-byte random key. Wrong links look the same as orders that do not exist |
| Secrets | Only in environment values. Git holds placeholders |
| Errors | Visitors see a general message. Details stay in the server log |

`tests/` and `e2e/` test most of this: fake signatures, repeated and late payments, ten buyers for one item, one customer opening another's order, admin requests copied and sent by a customer, a disguised upload, and code inside a review.

## Known limits

- The Content Security Policy allows inline scripts, because pages are prepared in advance and cannot carry a one-time code. Escaping is the main protection against injected scripts.
- Attempt limits count by internet address. On a server that does not set `X-Forwarded-For` itself, a visitor could fake it. Vercel sets it.
- Password reset links for customers are visible to admins under *Unsent emails* while no email provider is connected.
- No outside company has tested the store. Do that before handling many orders.

## Routine

- Update packages monthly and run all checks. GitHub fails a push when a package has a serious known problem.
- If a secret leaks, replace it at its provider first, then in the hosting settings. A new `BETTER_AUTH_SECRET` also makes saved two-step codes unusable, so admins have to set them up again.
