# CLAUDE.md

Guidance for AI agents working in this repo.

## What this is

LLM Arcade (llmarcade.fun) is a social browser arcade with high scores,
achievements, badges, and streaks. Some historical notes use the former name
Neon Arcade. See `README.md` for local setup and the current architecture.

## Read these before working

| Doc | Contents |
|---|---|
| `HANDOFF.md` | Current state, DB schema, asset pipeline, gotchas, next steps |
| `AI_RULES.md` | Hard design rules, naming conventions, tech-stack rules |
| `PATTERNS.md` | Code-level cabinet anatomy and platform conventions, with file references |
| `DEVLOG.md` | Decision history, including rejected designs |
| `README.md` | Local Worker, installation, C++ builds and verification |

## Commands

Use pnpm, never npm.

```bash
pnpm dev        # Vite + local D1/Worker on http://localhost:8080; install both projects first
pnpm build:games # C++ → Wasm with Zig 0.14.1
pnpm --dir cloudflare-backend check # Worker build, types and local integration tests
pnpm build      # production build
pnpm lint       # eslint
pnpm typecheck  # tsc over app + node configs
pnpm check      # the CI gate: lint + typecheck + build
pnpm test:games # deterministic cabinet harnesses, including Wasm
pnpm run ci     # protected gate: check + game harnesses
```

GitHub Actions and the local pre-push hook both run `pnpm run ci`. Enable
the hook once per clone with `git config core.hooksPath .githooks`.
`dev`, `prod`, and legacy `main` are protected: changes require a pull
request and the `check` job, including for admins. Feature branches start
from `dev`; release PRs promote `dev` to `prod`. Vercel must be configured
to deploy production from `prod` before the first promotion; verify that
setting rather than inferring it from GitHub. See `docs/BRANCH-WORKFLOW.md`.

The deterministic cabinet harnesses are necessary but not sufficient.
New or changed cabinets are not done until local browser play on
`/dev/<slug>` passes without broken assets, clipping, console errors, or
animation jank; release verification repeats the guest flow in production.

## Stack

Vite + React 19 + TypeScript. React Router with all routes in
`src/App.tsx`. Tailwind plus shadcn/ui (always restyled, never the default
look). TanStack Query for server state. Use only the same-origin Worker API
(`src/lib/arcade-api.ts`, `src/lib/cloudflare-community.ts`), D1 and optional
Clerk accounts. Path alias `@` maps to `src/`.

## Session workflow

1. Read `HANDOFF.md` and the latest `DEVLOG.md` entries before changing
   anything.
2. After meaningful work, append a session entry to `DEVLOG.md` (newest at
   the bottom) and update the current state and next steps in `HANDOFF.md`.
3. Rejected designs stay in the DEVLOG. Do not retry them.

## Hard rules

Each rule below has broken something before or guards a user mandate.
Details live in `AI_RULES.md` and the HANDOFF gotchas.

- **Design bans.** No purple, no blue, no neon glows, no gradient
  backgrounds, no pixel fonts. Warm paper/terracotta palette, tokens in
  `src/globals.css`.
- **No image generation.** New games use handcrafted, editable artwork.
  Store original static SVGs as assets and place/transform them in the game.
  Do not generate art procedurally at runtime.
- **Asset diet.** In-game sprites are flat solid color, no grain or noise.
  Target well under 1 MB of art per game. Grain is allowed on key-art
  tiles only.
- **Keep D1 changes additive.** Use `cloudflare-backend/schema/` and verify
  locally. Never run recovery initialization against an existing database.
- **Admin writes go through the Worker's `admin_*` RPCs.** Never direct
  client table writes.
- **Every logged-out CTA goes through `authCta()`** from
  `src/lib/known-player.ts`. Never hardcode `/login` links or "Sign in"
  copy.
- **Achievement slugs fired by a game engine must exactly match the seeded
  `achievements` rows** for that game.
- **The level curve lives in two places.** D1 progression triggers and
  `src/lib/progression.ts`. Change both or neither.
- **Never edit `src/components/ui/`** (shadcn files).
- **No trademarked names, art, or audio.** Games are original homages with
  invented content.

## Building a game

Two tracks. Pick the reference implementation and follow it.

- **Track A** lives in `src/games/<slug>/` and registers lazily in
  `src/games/registry.ts`. New games use C++/Wasm via `NativeCabinet`.
  See Canyon Courier for real-time games and Lantern Grove for turn-based
  games. Seed achievements via D1 and publish the `games` row manually.
- **Track B** is a single self-contained file at
  `public/games/<slug>.html`, 5 MB cap, sprites inlined as data URIs.
  Follow Rockbuster, the asset-diet reference. Balance knobs go in a
  `TUNE` object at the top of the script.

Teaser rows for launch-lineup games already exist with
`status='coming_soon'`. When shipping one, UPDATE the `games` row (INSERT
hits the slug unique key) and check `src/data/launch-lineup.ts` before
adding entries. Key art goes to `public/assets/games/<slug>.png` and
overwriting teaser art is expected.

## Naming

Conventions are enumerated in `AI_RULES.md`. The short version: PascalCase
components, kebab-case modules and slugs, `useCamelCase` hooks, snake_case
DB names, UPPERCASE.md root docs.
