# PC store

An online store for gaming PC components. "PC store" is a working name.

- Rules: `CLAUDE.md`
- Plan and progress: `docs/PLAN.md`
- Installed skills: `docs/SKILLS.md`

## Run it on a computer

Needs Node 24 and an empty Postgres database.

1. Copy `.env.example` to `.env` and fill it in.
2. Install, prepare the database, and start:

```bash
npm install
```

```bash
npm run db:deploy
```

```bash
npm run dev
```

## Checks

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, then `npm run test:e2e`. GitHub runs all of them on every push, plus a security audit of the packages.

`npm test` reads the database in `.env`, so never point it at real data.

## Hosting

| Part | Where | Notes |
|---|---|---|
| Website | Vercel project `pc-store` | Every branch gets a private test address that needs a Vercel login |
| Test database | Neon project `pc-store`, branch `test` | Used by all test addresses |
| Real database | Neon project `pc-store`, branch `production` | Empty and not connected yet |

Vercel runs database changes before each build (`vercel-build` in `package.json`). `main` has no database address in Vercel yet, so a build of `main` fails on purpose until the real one is added.

## Package notes

- TypeScript stays on 6.0 and Prisma on 7 until the lint tools and Better Auth support newer versions.
- `overrides` in `package.json` replaces two packages inside Prisma that have known security problems. Remove it when Prisma updates them.
