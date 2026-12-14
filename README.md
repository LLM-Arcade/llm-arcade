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

- **Dead End Depot:** Ray rewards precision. Fan trades speed for coverage
  across three enemies. Each third wave brings a Bellkeeper: land three hits
  during its warning or spend a pulse to silence it for 150 points. After the
  wave the fight moves to the next district. The rotating fourth perk can
  heal you during long chains, freeze the horde on pulse, or reduce pulse cost.
- **Cinder Run:** At 400 and 800 m, Local shields one crash on the next leg.
  Express runs 18% faster and doubles ticket points. A clean leg is worth 200;
  jump through the red seal above each set of hurdles for another 175.
  The best all-Express run earns 18,680 with all 50 tickets and 10 seals.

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
  For an existing hosted D1 database, review and apply this content separately
  with release approval. Do not replay the initial recovery schema or overwrite
  an existing slug. Deploy the matching frontend before enabling the rows.

## Verify

```sh
pnpm run ci
pnpm --dir cloudflare-backend check
pnpm audit
pnpm --dir cloudflare-backend audit
pnpm art:budget
```

Play the affected `/dev/<slug>` and `/game/<slug>` routes with touch and
keyboard as well. Hosted checks require separate approval; the historical
`.claude/skills/verify` scripts predate automatic guest creation and cannot
guarantee read-only access to the Worker.
