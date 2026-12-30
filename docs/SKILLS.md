# Skills in this project

| For | Skills | Source |
|---|---|---|
| Design | `frontend-design`, `web-design-guidelines`, `ui-ux-pro-max` | Anthropic, Vercel, TrebuchetDynamics/kit |
| 3D web | `threejs-react-three-fiber`, `threejs-shaders`, `threejs-performance` | Public skill copies |
| Animation | `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-react`, `gsap-performance` | GSAP |
| Blender | `blender-core`, `blender-hardsurface-modeling`, `blender-pbr-materials`, `blender-lighting-lookdev`, `blender-game-optimization`, `blender-export-pipelines` | EL4CTEO/blender-skills |
| Data | `neon-postgres`, `supabase`, `supabase-postgres-best-practices`, `prisma-cli`, `prisma-client-api` | Neon, Supabase, Prisma |
| Code and tests | `react-best-practices`, `webapp-testing` | Vercel, Anthropic |
| Security | `supply-chain-risk-auditor` | trailofbits/skills |

`skills-lock.json` records the exact version of the seven skills added for this project.

## Blender

The Blender skills call a `blender` program. If only the Python module is available, install it and use the adapter:

```bash
pip install bpy==5.3.1
```

```bash
BLENDER_EXE="$PWD/tools/blender" python3 .claude/skills/blender-core/scripts/run_in_blender.py --list
```

## Limits

- `supply-chain-risk-auditor` needs `api.osv.dev`, `api.npmjs.org`, `api.deps.dev` and `api.scorecard.dev` allowed in the cloud environment.
- Left out: `insecure-defaults` (a plugin that starts many agents, not a skill) and `stripe-best-practices` (the payment provider is not chosen).
- With the `bpy` module, the `web` export preset does not compress meshes. Compress GLB files with `@gltf-transform/cli` when the site is built. There is no graphics card, so large renders are slow.
