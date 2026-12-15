# LLM Arcade

React hosts the arcade. Each new game has a C++20 engine compiled to WebAssembly,
hand-authored vector artwork, and a small React view. Players and the catalog
use one same-origin `/api` served by a Cloudflare Worker and D1. A guest card
needs no sign-up; Clerk is optional for cross-device accounts.

## Run locally

Use Node 24 LTS and pnpm 12. Install both dependency trees:

```sh
pnpm install --frozen-lockfile
pnpm --dir cloudflare-backend install --frozen-lockfile --ignore-scripts
pnpm dev
```

If your Windows environment blocks symlinks, set
`$env:pnpm_config_node_linker='hoisted'` in PowerShell **before** installing
and keep that setting for subsequent pnpm commands in the same shell.

Open [localhost:8080](http://localhost:8080). `pnpm dev` builds the Worker and
starts Vite with a private, disposable Miniflare database and no hosted
credentials. Scores and guest cards reset when the server stops. Use the exact
`localhost` origin for cookies and writes. Restart after Worker or SQL edits.
Vite alone does not serve the API.

| Game | Play | Controls |
| --- | --- | --- |
| Dead End Depot | [/game/dead-end-depot](http://localhost:8080/game/dead-end-depot) | Hold and drag, or use arrows to aim and Space to fire. A/D sidestep, Q switches Ray/Fan, E uses a charged pulse. Pick a perk with 1–4 or tap it. |
| Cinder Run | [/game/cinder-run](http://localhost:8080/game/cinder-run) | Switch tracks with A/D or ←/→ and jump with Space or ↑. Pick Local (1) or Express (2) at each stop. Touch buttons do the same. |
| Canyon Courier | [/game/canyon-courier](http://localhost:8080/game/canyon-courier) | Tap a lane or use ↑/↓. Deliver up to six letters through a green post ring. Storms cost cargo and a life. |
| Lantern Grove | [/game/lantern-grove](http://localhost:8080/game/lantern-grove) | Tap a branch to rotate clockwise, or use arrows and Space. Connect every tile to the seed in five groves. |

`P` pauses and `M` mutes each game. The two 3D games require WebGL 2.
`/dev/<slug>` plays a cabinet without
submitting its score. `/games` includes the existing TypeScript and sandboxed
HTML games too.

### Rail-yard challenges

On the public game pages, choose a kit in the Rail locker before each run.
The Worker saves one selection per game on your card. The standard kit is
always available. `/dev/<slug>` skips the locker and uses the standard kit.

| Game | Unlock | Starting effect |
| --- | --- | --- |
| Dead End Depot | Clear wave 1 | Frost glass: one rank of Still time |
| Dead End Depot | Defeat the Bellkeeper | Blood amber: one rank of Siphon |
| Cinder Run | Collect 10 tickets | Bumper: shield the first leg |
| Cinder Run | Collect 5 seals in one trip | Postmaster: +100 per seal |

- **Dead End Depot:** Ray rewards precision. Fan trades speed for coverage
  across three enemies. A boss appears every third wave. During its warning,
  hit Bellkeeper three times, move out of Switchjack's marked spot (A/D or
  Dodge), or hit Stoker with Fan to prevent four reinforcements. A pulse
  counters any warning. The first counter against each boss earns 150 points;
  later counters still prevent the attack. After the perk choice, take Local
  for up to 15 HP or Express for a full pulse. Both routes preview the next boss.
- **Cinder Run:** At 400 and 800 m, Local shields one crash on the next leg.
  Express runs 18% faster and doubles ticket points. Local visits Pine Hollow
  and Brassworks; Express visits Saltwind Cut and Ember Pass. Mix the two
  routes freely. A clean leg is worth 200. The best all-Express run earns
  18,680 with all 50 tickets and 10 seals, or 19,680 with Postmaster.

## Change a cabinet

- Put game rules in `src/games/<slug>/engine.cpp`. `native/cabinet.hpp`
  defines score, outcome, medals and a seedable RNG. The React view loads the
  compiled module via `NativeCabinet` and maps the engine's medal bits to the
  exact D1 achievement slugs. Only real-time games request a frame loop.
- The small `engine.wasm` files are checked in so the app and hosted builds
  don't require a compiler. After editing C++, use Zig **0.14.1** (Clang and
  wasm-ld) on `PATH` or set `ZIG` to its executable. Run `pnpm build:games`
  and include the rebuilt binaries. CI checks for drift.
- Register the lazy view in `src/games/registry.ts`. Art sources are static
  SVGs under `public/assets/games/<slug>/`; square PNG exports are the covers.
- `src/games/rail-yard/` shares the 3D camera, scenery and instanced renderer.
  The two games share hand-drawn textures in `public/assets/games/rail-yard/`.
  Both C++ engines run independently of WebGL in `scripts/harness/originals.mjs`.
- `cloudflare-backend/schema/originals.sql` adds these four games and sixteen
  achievements. Reapplying it refreshes the two rail games' descriptions and
  controls without resetting play counts, awards or publication settings.
  It runs automatically **only in the local dev database**.

### Release order (preview first, then production)

Use the [branch workflow](docs/BRANCH-WORKFLOW.md). Git promotion does not
update the Worker or D1. For each approved target:

1. Verify the exact Vercel origin, Worker and D1 binding. Review the existing
   database and back it up. Check game and achievement IDs and slugs for
   collisions. Do not replay recovery initialization.
2. Apply only `cloudflare-backend/schema/rail-loadouts.sql` to add the empty
   selection table. Deploy the matching Worker with the existing target's
   bindings, secrets and exact approved origin. Do not trust wildcard origins.
3. Verify the matching frontend deployment before applying `originals.sql`
   as **one atomic batch**: its new rows are published immediately. A slug
   constraint failure means an identity collision; stop and inspect it rather
   than retrying individual statements. Verify all four game IDs and slugs and
   the sixteen achievement ID/game/slug mappings against the seed. Test as a
   fresh guest, earn a medal, replay, equip the kit and reload. Verify the kit
   and score.
4. If rollback is needed, unpublish just the newly added games via admin
   before reverting the frontend and Worker. Keep the table and earned data.

## Verify

```sh
pnpm run ci
pnpm --dir cloudflare-backend check
pnpm audit
pnpm --dir cloudflare-backend audit
pnpm art:budget
```

Play the affected `/dev/<slug>` and `/game/<slug>` routes with touch and
keyboard as well. Hosted checks require separate approval. The read-only
`.claude/skills/verify` browser guard always blocks guest creation. Only a
reviewed `origin/dev` key can classify the exact `{}` startup request
separately from unexpected writes. Use schema-3 receipts. Verification
servers use local Miniflare, never hosted D1. This does not replace an
authorized guest playtest on the matching deployment.
