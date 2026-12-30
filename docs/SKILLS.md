# Skills in this project

| For | Skills | Source |
|---|---|---|
| Design | `frontend-design`, `web-design-guidelines`, `ui-ux-pro-max` | Anthropic, Vercel, TrebuchetDynamics/kit |
| 3D web | `threejs-react-three-fiber`, `threejs-shaders`, `threejs-performance`, `threejs-loaders`, `threejs-asset-pipeline` | Public skill copies; the last two from CloudAI-X/threejs-skills |
| Animation | `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-react`, `gsap-performance` | GSAP |
| Blender | `blender-core`, `blender-hardsurface-modeling`, `blender-pbr-materials`, `blender-lighting-lookdev`, `blender-game-optimization`, `blender-export-pipelines` | EL4CTEO/blender-skills |
| Data | `neon-postgres`, `supabase`, `supabase-postgres-best-practices`, `prisma-cli`, `prisma-client-api` | Neon, Supabase, Prisma |
| Store pages | `storefront-best-practices` | medusajs/medusa-agent-skills |
| Login | `better-auth-best-practices`, `better-auth-security-best-practices`, `two-factor-authentication-best-practices` | better-auth/skills |
| Code and tests | `react-best-practices`, `webapp-testing` | Vercel, Anthropic |
| Security | `supply-chain-risk-auditor` | trailofbits/skills |

`skills-lock.json` records the exact version of the 13 skills added for this project.

## Not stored in this repository

This repository is public, and no licence file was found for these four approved skills: `storefront-best-practices`, `better-auth-best-practices`, `better-auth-security-best-practices`, `two-factor-authentication-best-practices`. To use them, copy each folder from its source at the commit and path in `skills-lock.json` into `.claude/skills/<name>/`. Do not commit them unless their licence allows it.

The licence for `threejs-loaders` and `threejs-asset-pipeline` is in `docs/licenses/threejs-skills-MIT.txt`.

## Blender

The Blender skills call a `blender` program. If only the Python module is available, install it and use the adapter:

```bash
pip install bpy==5.3.1
```

```bash
BLENDER_EXE="$PWD/tools/blender" python3 .claude/skills/blender-core/scripts/run_in_blender.py --list
```

## Where project rules win

`CLAUDE.md` comes before any skill. Known conflicts:

- `storefront-best-practices` says to show Medusa prices without dividing by 100. This store does not use Medusa and keeps prices in the smallest currency unit, so format them before display.
- It suggests badges, reviews, "only X left" and countdowns. Show them only when they are backed by real data.
- It suggests adding a product's first variant to the cart, and removing or reducing items that run out at checkout. Ask the customer instead.
- It allows login tokens in `localStorage`. Use Better Auth's secure cookies.
- The Better Auth examples with a `/auth` cookie path or wildcard trusted origins are examples only. Keep rate limits in the database, not in memory, because Vercel runs many instances.

## Limits

- `supply-chain-risk-auditor` needs `api.osv.dev`, `api.npmjs.org`, `api.deps.dev` and `api.scorecard.dev` allowed in the cloud environment.
- Left out: `insecure-defaults` (a plugin that starts many agents, not a skill) and `stripe-best-practices` (not approved; Stripe is called directly).
- With the `bpy` module, the `web` export preset does not compress meshes. Compress GLB files with `@gltf-transform/cli` when the site is built. There is no graphics card, so large renders are slow.
