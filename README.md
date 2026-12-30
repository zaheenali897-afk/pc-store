# Gaming hardware store

A complete online store for gaming PC components: a scrolling 3D homepage, shop, checkout, customer accounts, blog and an admin area where the owner changes everything.

- Set up, connect services, go live, back up: `docs/SETUP.md`
- What is protected and what is not: `docs/SECURITY.md`
- What works and what is left: `docs/PLAN.md`
- Rules for changing the code: `CLAUDE.md`

## Run it on a computer

Needs Node 24 and an empty Postgres database (version 16 or newer).

1. Copy `.env.example` to `.env` and fill in the first two values.
2. Run these one after another:

```bash
npm install
```

```bash
npm run db:deploy
```

```bash
npm run db:demo
```

```bash
npm run dev
```

`db:demo` adds six sample products and three articles. Leave it out for an empty store. Register an account in the store, then open the admin for it:

```bash
npm run admin -- you@example.com
```

## Checks

| Command | What it checks |
|---|---|
| `npm run lint` and `npm run typecheck` | Code quality and types |
| `npm test` | Prices, stock, orders, refunds and payment messages. Writes to the database and only runs against a local one |
| `npm run build`, then `npm run test:e2e` | A real browser shops, signs up and runs the admin, on a computer and a phone. Needs the sample products |

GitHub runs all of them on every push, plus a security audit of the packages.

## Package notes

- TypeScript stays on 6.0 and Prisma on 7 until the lint tools and Better Auth support newer versions.
- `overrides` in `package.json` replaces two packages inside Prisma that have known security problems. Remove it when Prisma updates them.
