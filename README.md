# LLM Arcade

React hosts the arcade. New in-house games have a C++20 engine compiled to
WebAssembly, hand-authored vector artwork and a small React view. Games built
elsewhere ship as one sandboxed HTML file. Players and the catalog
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
| Canyon Courier | [/game/canyon-courier](http://localhost:8080/game/canyon-courier) | Start each flight with Space or tap Start. Tap a lane or use ↑/↓. Deliver up to six letters through a green post ring. |
| Lantern Grove | [/game/lantern-grove](http://localhost:8080/game/lantern-grove) | Tap a branch to rotate clockwise, or use arrows and Space. Connect every tile to the seed in ten groves. |
| Dead Air | [/game/dead-air](http://localhost:8080/game/dead-air) | WASD moves, the mouse looks, Space jumps and E uses. Aim at a red camera lamp and right-click to cut to it. Left-click fires. Touch and gamepad work too. |

`P` pauses and `M` mutes each game. The two rail-yard games require WebGL 2.
`/dev/<slug>` plays a React cabinet without submitting its score. `/games` includes the existing TypeScript and sandboxed
HTML games too.

### Runs and progression

Dead End Depot is endless. Each of the other three games has ten levels
per run. A win or loss ends the run and submits one score; replay starts
at level one. Unlocked medals and equipped kits stay on the player card.

- **Canyon Courier:** Flights get faster and stormier, with four to eight
  post rings each. Only delivered mail counts toward the flight goal.
  Skipping a ring can earn a full-bag bonus, but a storm costs the entire
  bag and one heart. A cleared flight restores one heart, up to three.
- **Lantern Grove:** Groves 1–5 use a 4×4 board. Groves 6–10 use a 5×5
  board. The spare turn allowance drops every two levels, from six to two.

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
- **Cinder Run:** Ten 400 m levels, with nine route choices. Local shields
  one crash and cycles through Pine Hollow, Brassworks and Redrock Depot.
  Express visits Saltwind Cut or Ember Pass, runs 18% faster and doubles
  ticket points. A clean level is worth 200. Collecting all 166 tickets
  and 34 seals on a perfect all-Express run earns 65,960 with the standard
  kit or 69,360 with Postmaster.

### Dead Air

`public/games/dead-air.html` is the built, self-contained release of a separate
TypeScript project. Don't edit it here: change its source, rebuild and copy
the file over. It sends results only when its parent is the live site, one
of this project's Vercel previews or the same localhost origin. The score is
the pledge total in dollars, posted once from the sign-off card. Its frame is
allowed to capture the mouse; frames for uploaded games (`created_by` set)
are not. The cover is drawn in `public/assets/games/dead-air/cover.svg`.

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
- `cloudflare-backend/schema/originals.sql` adds these five games and nineteen
  achievements. Reapplying it refreshes descriptions, controls and medal
  hints. It raises the original Cinder Run and Canyon Courier limits
  (20,000 and 30,000) to 70,000 without resetting custom limits, play
  counts, awards or publication settings.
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
   than retrying individual statements. Verify all five game IDs and slugs and
   the nineteen achievement ID/game/slug mappings against the seed. Check
   that both longer runs have a score cap of at least 70,000. Test as a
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
