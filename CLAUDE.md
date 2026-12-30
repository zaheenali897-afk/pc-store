# PC store

An online store for gaming PC components. "PC store" is a working name.

**Status: building.** The owner approved `docs/PLAN.md`. Work on one step at a time and wait for the owner before the next.

## Decisions still needed from the owner

- Store name and look
- Country and currency. They decide the payment provider, tax, delivery and cash on delivery.
- Real products, prices, stock and photos

## Separate from other projects

This project has its own repository, database, storage, hosting and secrets. Never read from, connect to, copy from or change the owner's other projects (Flame Theory, Crave House, HDIAMOND). Check the git remote before every push.

## Stack

Setup, commands and hosting are in `README.md`.

Next.js 16, React 19, TypeScript, Tailwind 4 · React Three Fiber, Drei, GSAP, Lenis · Neon Postgres with Prisma 7 · Better Auth · Supabase Storage · Vitest and Playwright · Vercel. Payments are not chosen. Read the docs bundled with the installed Next.js version before writing Next.js code.

## Store rules

- **Money:** store prices as whole numbers in the smallest currency unit, with the currency. The server works out every price, discount, tax, delivery cost and total. Never trust an amount from the browser.
- **Stock:** reserve and reduce stock inside a database transaction. Two people must not be able to buy the last item.
- **Orders:** save the name, price and tax of each item as they were at purchase. Move orders only through allowed steps, and record who changed them.
- **Payments:** card details never touch our server. Mark an order paid only after a verified message from the provider. Handle repeated messages safely. Never show a payment as successful when it was not.
- **Compatibility:** check parts in tested server code: CPU socket and chipset, BIOS support, RAM type and slots, graphics card length, cooler height, case and motherboard size, power supply wattage and connectors. Missing data gives "not known", never "compatible".
- **Honesty:** no invented reviews, ratings, stock levels, countdowns, benchmarks or specifications. Take specifications from the manufacturer and keep the source.

## Security

- Check permissions on the server for every action. Customers see only their own orders, addresses and reviews.
- Validate all input on the server. Limit repeated attempts at login, checkout and coupons. Admins use two-step login.
- Keep secrets out of git, logs, chat and browser code. Commit only `.env.example` with placeholders.

## 3D and speed

- 3D must never block shopping. Every scene needs a still image for slow phones, reduced motion and no WebGL.
- Do not use brand logos or copy a maker's exact product design without permission.
- Aim for GLB files under 1 MB each and a main page that loads in 2.5 seconds on a mid-range phone.

## Skills

See `docs/SKILLS.md`. Read a new skill in full and get the owner's approval before installing it.

## Done means checked

Run type checks, lint, unit tests and browser tests before saying something works. Look at pages on phone and desktop. Report failures and skipped checks plainly.
