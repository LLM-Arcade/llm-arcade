# LLM Arcade — Devlog

Running log of decisions and actions. Newest at the bottom.

---

## Session 1 — Foundation & Phase 1

**Goal:** Design system + Coming Soon experience from the v2 spec
(`.dyad/plans/chat-1-plan.md`).

**Actions**
- Connected Supabase; created `waitlist`, `playtest_applications`,
  `site_settings` (RLS + explicit grants, insert-only for visitors,
  single-row settings with `launched=false`).
- Built Landing (waitlist form with duplicate-email-as-success), `/faq`
  (deep-linkable accordions), `/playtest` (application form + perks),
  `LaunchGate` on `/`.

**Design v1 — "neon violet" (REJECTED)**
- Dark indigo base, electric violet/cyan/pink, glow rings, Space Grotesk,
  ASCII-rain hero. Straight from the spec's §2 token table.
- **Verdict:** user rejected hard. It was the textbook "AI slop" aesthetic —
  dark mode + purple glow + glassy rounded cards. Confirmed via web search
  that this is literally the recognized generic-AI look.

## Session 2 — Design v2 — "warm CRT / attract mode" (REJECTED)

**Decision:** kill all purple/blue. Went warm near-black + signal red +
marquee amber + phosphor green, Press Start 2P pixel wordmark, hard 4px
offset shadows, scanlines, scrolling ticker, blinking "OPENING SOON".

**Verdict:** rejected — "childish, lazy." Pixel-font cosplay and neubrutalist
hard shadows read as a costume, not a design. A severe editorial follow-up
(sharp corners, condensed display type) was started and cancelled midway —
too far the other direction.

## Session 3 — Design v3 — "down to earth" (APPROVED ✅)

**Reference:** user shared a Poki screenshot — take the *layout energy*
(games-first, dense tile wall, real product feel), not the colors.

**Decisions**
- Palette: warm paper `#F6F1E7`, ink text, terracotta `#C4491F` primary,
  olive + mustard support. Light theme. No neon anywhere.
- Type: Bricolage Grotesque display, Inter body, JetBrains Mono for data.
- Layout: sticky header → compact hero with inline waitlist → game tile wall
  (featured 2×2 + 1×1 tiles, "SOON" chips, era tags) with utility tiles mixed
  into the grid (playtester recruit, catalog stat) → facts strip → footer.
- Visuals carry the design: generated 8 cohesive key-art pieces (flat vector,
  earthy palette, paper grain) for the launch lineup instead of placeholders.
- Craft: focus rings, `aria-pressed` chips, lazy images + real alt text,
  reduced-motion safe, soft shadows + hairline rings.

**Verdict:** approved ("great").

## Session 4 — Brand assets & docs

**Actions**
- Logo: round terracotta arcade-token mark with cream joystick
  (`public/assets/brand/logo-mark.png`) — now in header, footer, favicon.
- 4 more key-art tiles: Sky Defense, Gem Columns, Kickflip City, Trailbound.
  Wall now shows **12 of 30 revealed**.
- Wrote `HANDOFF.md` (state, rules, pipeline, next steps) and this devlog.

**Standing rules distilled from feedback**
1. Never purple/blue/neon-glow ("AI slop").
2. Never pixel-font/blinking childish retro.
3. Games and imagery first; the layout should feel like a real product.
4. Warm, grounded palette; craft details matter (a11y, motion restraint).

**Next:** Phase 2 — auth (Google OAuth), profiles, game registry,
`/game/:slug` with sandboxed player + Arcade SDK, leaderboards.

## Session 5 — Conventions & session-handoff prep

**Actions**
- Audited all file/asset names; established conventions (PascalCase
  components/pages, kebab-case modules/assets, `useCamelCase` hooks,
  UPPERCASE root docs, snake_case DB). Asset slugs already matched — no
  renames needed.
- Extracted the landing's inline game array into `src/data/launch-lineup.ts`
  (typed `RevealedGame`, `Era` union, `TOTAL_LAUNCH_GAMES`, `gameArtPath()`);
  the "N OF 30 REVEALED" counter is now derived, not hardcoded.
- Rewrote `AI_RULES.md` as the persistent entry point for fresh sessions:
  doc index (HANDOFF/DEVLOG/spec), non-negotiable design rules, naming
  conventions, stack notes.

**Convention:** every future session appends a DEVLOG entry and keeps
HANDOFF.md's "Current state" section truthful.

## Session 6 — Phase 2: Platform core ✅

**Goal:** auth + profiles, game catalog, sandboxed player + Arcade SDK,
leaderboards, ratings/favorites/comments (spec §9 Phase 2).

**Schema:** `profiles` (signup trigger; username from email; **first account
becomes admin** so the gate can be operated without manual SQL), `games`
(12 seeded from the lineup), `scores`, `ratings`, `favorites`, `comments`,
plus `get_leaderboard()` and `increment_play_count()`. Anti-cheat v1 lives in
RLS itself: published-game check, per-game `score_cap`, 1 insert/10s/user/game.
`profiles` uses **column-level UPDATE grants** so users can never touch
role/xp/level.

**Decisions**
- **Custom login page** instead of `@supabase/auth-ui-react`: the package
  predates React 19 (peer-dep risk) and default-styled auth would violate the
  "never ship default shadcn/generic look" rule. Google OAuth button + email/
  password, `?next=` redirect, open-redirect guarded. Google works once the
  provider is enabled in the Supabase dashboard; email works immediately.
- **Launch gate bypass** for playtester/moderator/admin with a mustard
  preview banner; gate now wraps `/games` and `/game/:slug` too.
- **Guest score interception** (spec §4.4): run held in sessionStorage
  (30 min TTL, keeps best of multiple guest runs), auto-claimed after
  sign-in. Zero-score runs are never submitted.
- **Daily/weekly = rolling 24h/7d windows** (simpler + honest; labeled in UI).
- **Shipped one Track-B game early** (Flap Hero, `public/games/flap-hero.html`)
  even though games are Phase 6 — the platform loop (SDK → score → board →
  claim) needed a real cabinet to be testable end-to-end. It's the reference
  implementation for the external-agent brief: manifest JSON block, SDK
  postMessages, attract state, pause, touch + keyboard, palette-conformant.
- Achievements: SDK parses `ARCADE_ACHIEVEMENT` and Flap Hero fires them, but
  the platform ignores them until the Phase 3 manifest-validated engine.

**Deferred:** avatar upload (needs Storage), SAVE/LOAD persistence, friend
filter, board virtualization, mod deletion of comments.

**Addendum (user decisions):**
- Landing header now links to Games + Sign in (there was no door in).
- **Game floor opened to guests pre-launch** — user asked to "just play as
  guest". `LaunchGate` now wraps only `/`; `/games` + `/game/:slug` are
  public. Guest interception (play → held score → sign in to claim) is now
  fully testable pre-launch. Revisit gating at Phase 7 if secrecy matters.
- Google OAuth attempt surfaced `validation_failed: provider is not enabled`
  (raw JSON from the authorize endpoint — supabase-js builds the URL
  client-side, so no catchable pre-redirect error). Needs dashboard setup;
  email/password remains the working path.
- **In-game art must be real generated assets, not programmatic canvas
  shapes** (user: vector-drawn bird = "low quality"). Flap Hero now renders
  4 AI-generated sprites: parallax valley backdrop, carved pillar texture
  (cap = top 16% of the texture, mirrored for the top pipe), scrolling
  ground strip, and the bird. The bird is generated on solid magenta,
  inlined as a data URI (1.3 MB → 1.7 MB HTML, under the 5 MB Track-B cap)
  and chroma-keyed + trimmed at runtime — data URIs dodge canvas tainting
  inside the opaque-origin sandbox, where URL-loaded images can't be read
  back. Vector drawing kept only as a silent fallback. This is now part of
  the Track-B agent brief: ship real art, inline anything needing pixel work.

**Session close — state for session 7:** zero accounts in the DB (first
signup → admin) · Google provider still disabled (email/password works) ·
Flap Hero is the only published cabinet; no scores/comments/ratings data yet ·
full recipe + rules distilled into HANDOFF.md and AI_RULES.md. Next: verify
the play → score → claim loop end-to-end, then start **Phase 3 (progression)**
— achievements engine first so Flap Hero's manifest events stop being ignored.

## Session 7 — Phase 3: Progression ✅

**Goal:** achievements engine, XP/levels/streaks, badges, activity feed +
follows, real Arcade Home (spec §9 Phase 3).

**Security fix first:** discovered `profiles` had **full-table UPDATE granted
to anon+authenticated** — any signed-in user could have set their own
role/xp/level (RLS row policy alone doesn't restrict columns). Revoked and
re-granted column-level UPDATE on username/display_name/avatar_url/bio only.
`updated_at` is now maintained by a `touch_updated_at` trigger (Settings no
longer writes it — it would be denied). Rule going forward: after ALTERs on
profiles, re-check `information_schema.column_privileges`.

**Schema:** `achievements` (per-game manifest defs; Flap Hero's 6 seeded from
its JSON block), `user_achievements`, `xp_events`, `badges` (7 seeded) +
`user_badges`, `follows`, `activity_events`; `profiles` gains
streak_days/best_streak/last_play_date. Clients can only write `follows`;
everything else moves through SECURITY DEFINER functions with EXECUTE revoked
where internal (`grant_xp`, `award_badge`).

**Engine decisions**
- `unlock_achievement(game_id, slug)` RPC validates against the approved
  manifest (published games only), is idempotent, grants XP, logs activity,
  checks Completionist. Client-trust accepted like scores (v1 stance).
- XP economy: +10/score (200/day cap), +25 first play of day, achievement =
  manifest xp, badge rarity 25/50/100/200, #1 takeover +50. **Level =
  min(50, floor(sqrt(xp/40))+1)** — mirrored in `src/lib/progression.ts`.
- Streaks = consecutive **UTC** days with ≥1 score, updated in the score
  trigger; freeze token deferred.
- Chart-topper/top_rank only fires when #1 changes hands; era-tourist gated
  until ≥5 eras have published games; playtester badge auto-awards via role
  trigger (ready for Phase 4 approvals).
- Guests: achievements are NOT held/claimed (only scores are) — Achievements
  tab tells them; keeps the held-run payload simple.

**UI:** Achievements tab on GameDetail (locked hint + global unlock %,
unlocked date), stamp-animation unlock toast, `/creator/:username` (level
ring, stats strip, badge case, follow, top scores/achievements/activity),
real Arcade Home (Spotlight = featured/most-played published game until the
Phase 4 admin picker, ScoreTicker marquee — animates only with ≥5 rows,
rails, streak card, global feed), Profile link in the header menu.

**Session close — state for session 8:** still zero accounts; nothing
runtime-tested against real data (type checks clean, RPCs smoke-tested in
SQL). **First action next session: sign up and run the whole loop** — score
→ XP/streak → toasts → badges → feed → profile — then start Phase 4
(upload wizard + admin, incl. spotlight picker and playtester approvals).

## Session 8 — Sign-up default + Arcade Home for all players

**User feedback:** sign-up should be the default for browsers without an
account, and "we don't even have a home page yet" — the Arcade Home existed
but was invisible: the gate only showed it to playtester/mod/admin, and with
zero accounts everyone was stuck on the Landing.

**Decisions**
- **`na-known-player` localStorage flag** (`src/lib/known-player.ts`), set in
  AuthContext whenever a session exists (covers email, OAuth, restored
  sessions) and deliberately **never cleared on sign-out**. Login defaults:
  fresh browser → "Join the arcade" (sign-up), known device → "Welcome back"
  (sign-in). Toggle link unchanged; storage failures fail open to sign-up.
- **Gate loosened (user decision):** pre-launch, guests still get the
  Landing (waitlist front door), but **any signed-in user** now gets the
  real Arcade Home with a "PRE-LAUNCH PREVIEW · SCORES & STREAKS ALREADY
  COUNT" banner. Role-only bypass is gone; revisit at Phase 7 if needed.

**Next: Phase 4 (upload wizard + admin) in a new chat** — review queue that
seeds `achievements` from manifests, Storage hosting for Track-B files,
spotlight picker, score wipes, role grants, playtester approvals. Still zero
accounts: first signup becomes admin and should playtest the full
progression loop before building on top of it.

## Session 9 — Pre-flight verification of the progression loop

**Goal:** clear the runway for the first live playtest (HANDOFF next-step 1)
by verifying everything server-side that can be verified without a human.

**Verified green (SQL + code inspection):**
- Data state: `launched=false`, 0 accounts (next signup → admin, confirmed
  in `handle_new_user` source), 0 scores/unlocks/activity — clean slate.
- Seeds: 7 badges, Flap Hero published (`score_cap` 1000) with its 6
  manifest achievements; slugs in `public/games/flap-hero.html` match the
  seeded rows exactly (checked via file scan — grep false-negatives on the
  1.7 MB data-URI lines, don't trust it for that file).
- Wiring: `GamePlayer` routes `onAchievement` → `unlock_achievement` RPC
  (signed-in only) and invalidates profile/activity/ticker queries on score
  submit.
- Engine plumbing: all 4 triggers present (`on_score_progression`,
  `on_role_badges`, `on_profiles_touch`, `on_auth_user_created`); EXECUTE
  correctly revoked on `grant_xp`/`award_badge`, `unlock_achievement`
  authenticated-only; RLS enabled on all 16 public tables.

**One fix:** `anon`+`authenticated` still held a leftover **full-column
INSERT grant on `profiles`** (incl. role/xp/level) from before the session-7
column-grant fix. Not exploitable today (profiles has no INSERT policy), but
clients never insert profiles — revoked. Grants now: SELECT all columns,
UPDATE on the 4 safe columns only, no INSERT.

**Addendum — split auth routes (user request):** `/login` and `/signup` are
now separate routes rendering the one `Login` component (mode derived from
the URL — truthful, shareable, back-button-friendly). The session-8
sign-up-first default survives as a redirect: fresh devices (no
`na-known-player` flag) hitting `/login` are `Navigate`d to `/signup` with
the query string preserved, so every existing `/login?next=…` link in the
app keeps working unchanged. The mode toggle is now a real `<Link>` between
the routes (carries `?next=`, sets location state `manual` so an explicit
"Sign in" choice on a fresh device isn't bounced straight back). The two
routes swap without remounting, so a mode-change effect clears stale
error/notice copy.

**Addendum 2 — consistent auth CTAs (user request):** every logged-out CTA
was hardcoded "Sign in" → `/login`, so fresh visitors clicked a button
labeled "Sign in" and landed on "Join the arcade" — inconsistent. New
`authCta(next?)` helper in `src/lib/known-player.ts` is the single source
of truth: known devices (flag set) get "Sign in" → `/login`, fresh devices
get "Sign up" → `/signup`, with `?next=` encoded in one place. Rewired all
8 call sites: SiteHeader, Landing header, GamePlayer game-over panel
("Sign up to claim this score"), CommentsPanel composer gate,
AchievementsPanel guest note, StreakCard, CreatorProfile follow button,
Settings auth redirect. Login's held-score banner copy is mode-aware now
too. **Rule going forward: never hardcode `/login`/`/signup` links or
"Sign in" copy in components — always `authCta()`.**

**Addendum 3 — Google button fails in-app now:** user hit the session-6
`validation_failed: provider is not enabled` raw-JSON page again. The
provider still needs dashboard setup (Google Cloud OAuth client + enable in
Supabase Auth providers — can't be done via SQL). Code-side fix: the Google
button now calls `signInWithOAuth` with `skipBrowserRedirect: true`, probes
the authorize URL with `fetch(..., { redirect: "manual" })`, and only
navigates when the endpoint doesn't answer 400 — a disabled provider shows a
friendly in-app error instead of dumping the player on raw JSON. Probe
failures (CORS/network) fall through to navigation, so a working provider
is never blocked.

**Addendum 4 — production domain:** `llmarcade.fun`. Supabase auth URL
config set up around it: Site URL `https://llmarcade.fun`, redirect
allow-list `https://llmarcade.fun/**` + `http://localhost:8080/**` (dev).
Google OAuth client (when enabled) needs `https://llmarcade.fun` as an
authorized JS origin; the redirect URI stays the Supabase callback.

**Next:** the human playtest itself (sign up → play → score/XP/streak →
toasts → badges → feed → profile → ticker), then Phase 4.

## Session 10 — Playtest verified + Phase 4: Upload pipeline & Admin ✅

**Playtest happened.** First account signed up (→ admin) and played Flap
Hero. Verified server-side, ledger math exact: first-flight unlock (+10),
daily +25 / score +10, first-coin (+25), chart-topper (+100, correctly
treated the first-ever score as a takeover), top-rank +50 → **220 XP =
level 3**, streak 1, six activity events incl. two level-ups. Zero
anomalies — the Phase 3 engine works on real traffic.

**Security first — the grants story was fiction.** The audit revealed
Supabase's platform default grants ALL on every table to anon+authenticated
(the sessions 7/9 fixes had only patched `profiles`). Not exploitable —
RLS default-denies writes without policies — but the "explicit grants"
convention existed only on paper. Fixed for real: `REVOKE ALL` on every
public table, explicit re-grants matching the RLS policy map exactly
(xp_events auth-SELECT only, waitlist/playtest INSERT-only + new
admin-read policies, etc.), plus `ALTER DEFAULT PRIVILEGES` so **future
tables start with zero client grants — CREATE TABLE now requires explicit
GRANTs or requests fail**. New `is_admin()` helper (SECURITY DEFINER).

**Phase 4 schema:** `game_submissions` (pending/approved/rejected, manifest
+ checklist jsonb, versioning; own+admin SELECT, own INSERT ≤3 pending),
`games.art_url`, `site_settings.spotlight_game_id`, `creator` badge
(silver, 8 total), public `games` Storage bucket (5 MB, html+images,
uploads locked to `<uid>/…` folders, files immutable).

**Admin RPCs** (all SECURITY DEFINER + internal `is_admin()`):
`admin_review_submission` — reject-with-reason or approve → validates
manifest server-side, creates/updates the `games` row (Storage public URLs
in `html_path`/`art_url`), **syncs `achievements` by (game_id, slug) with
prune** (manifest = the approved set; removals cascade unlocks — surfaced
in the review UI, intentional), Creator badge, all in one transaction ·
`admin_wipe_scores` · `admin_set_role` (self-change blocked; playtester
badge auto-fires) · `admin_update_game` (status/featured) ·
`admin_set_spotlight` (published-only, NULL = automatic) ·
`admin_set_launched` · `admin_review_playtest` (email-match role grant,
only upgrades plain players).

**UI:** `/upload` 3-step wizard (manifest form editor with auto-kebab
slugs; 5 MB/2 MB client validation; slug-taken + already-queued checks;
**test flight** = srcDoc iframe in the production sandbox with a live SDK
checklist — submit requires READY + SCORE, unknown achievement slugs get a
red callout), `/uploads` (status chips, rejection reasons verbatim,
new-version/resubmit via location state), `/admin` (section chips: Review
queue with pending-count badge + sandbox preview + manifest diff (+/~/−),
Games (status/featured/spotlight/wipe with confirms), Players (search +
role select), Signups (playtest approve/decline + waitlist CSV export),
Site (launch flag behind a scary confirm). Header menu: My uploads for
everyone, Admin for admins. Home spotlight honors the admin pick with the
old automatic fallback; `gameArt()` resolves Storage art vs the /assets
convention everywhere.

**Craft note:** slug inputs sanitize per keystroke to `[a-z0-9-]` but must
not run `kebab()` per keystroke — it strips trailing hyphens, which makes
typing one impossible. Caught and fixed in both slug fields.

**Session close — state for session 11:** 1 account (admin), Flap Hero
still the only cabinet, upload pipeline untested with real traffic. Next:
run a Track-B game through the full pipeline (second account → wizard →
queue → approve → floor), then Phase 5 (chat) / Phase 6 (Track-A games,
Munch Maze first) — Track-B agent briefs can now point at the real wizard.

## Session 11 — Phase 6 begins: Munch Maze 🌳

**User decision:** skip the second-account pipeline test entirely and jump
the phase order — games now, chat later. Phase 5 formally deferred; noted
in the plan's progress tracker.

**Shipped: Munch Maze**, the first Track-A cabinet (`src/games/munch-maze/`,
registered in the previously-empty `gameRegistry`). Published with 7 seeded
achievements (`first-maze`, `full-course`, `untouchable`, `ghost-hunter`,
`seed-baron`, `deep-runner`, `maze-legend` — slugs mirror the engine's
`achieve()` calls).

**Design decisions**
- **Original 19×21 maze** (not the classic layout — IP hygiene), defined as
  legend strings in `maze.ts`. Hand-checked: no dead ends, tunnel row wraps,
  4 power acorns, 158 seeds, ghost house with one-way door.
- **Engine as a framework-free class** with an event queue the React shell
  drains once per frame (sfx / achievements / gameover→onScore). Center-
  snapped grid movement: turns only at tile centers, instant reversals,
  capped dt so nothing tunnels through walls.
- **Ghost AI = classic target-tile model, renamed personalities:** Rusty
  (direct chase), Sprig (4 ahead), Marigold (mirrors Rusty through a point
  2 ahead), Bramble (shy — retreats inside 8 tiles). 7s scatter / 20s chase;
  frightened pauses the mode clock; staggered house releases at 0/2.5/5.5/
  8.5s.
- **Eaten ghosts fade out and respawn in the house** instead of returning as
  "eyes" — eyes would have required drawn art, which the no-programmatic-art
  rule bans. Fade + respawn reads fine and keeps the rule intact.
- **Sprite pipeline evolved for Track A:** same magenta-key generation
  recipe, but same-origin means runtime `getImageData` is legal — no data-
  URI inlining. New trick: single-generation **multi-frame sheets** (2-frame
  muncher chomp, 5-ghost row incl. frightened cream variant, 3-item row)
  keep style consistent across frames; slicing detects transparent gaps and
  falls back to equal columns; every frame gets bbox-trimmed. Walls are the
  generated hedge texture as a canvas pattern.
- **Palette conformance in-game:** frightened state is pale cream (not the
  classic blue — blue is banned), ground is dark soil, HUD/overlays use the
  site's mustard/olive/terra chips. WebAudio synth blips (original, no
  samples), M mute / P pause / auto-pause on tab hide, swipe steering on
  touch.
- Berry bonus at 60/120 seeds eaten spawns below the house (300 + 100·level
  capped). Ghost combos 200→1600. Fright duration 7.5s shrinking to 2s by
  maze 6; ghost speed +0.25 tiles/s per maze, capped just above player
  speed.

**State for session 12:** Munch Maze is **untested by a human** — engine
logic was desk-checked only. First action: playtest it (tuning constants
live at the top of `engine.ts`; watch for sprite-sheet slicing artifacts —
regenerate sheets with clearer spacing if frames clip). Then keep shipping
Phase 6 games (Rune & Ruin next per spec order) and circle back to the
pipeline test + Phase 5 chat eventually.

## Session 12 — Two more cabinets: Rune & Ruin ⚔ and Trailbound 🐂

**Shipped #2: Rune & Ruin** (`src/games/rune-ruin/`, Track A, 8 seeded
achievements) — the classic-Rogue homage and the **precedent for the whole
Text & Originals shelf**: the board is a real DOM character grid (JetBrains
Mono spans), *typography, not canvas* — fonts are not programmatic art, so
the no-drawn-art rule stays intact with zero sprites needed.

- 40×22 procgen floors (rooms + L-corridors + one loop), Bresenham LOS,
  radius-7.5 FOV with remembered-tile dimming.
- Turn-based engine, same event-queue contract as Munch Maze but **no rAF
  loop** — the shell runs one engine turn per input. 9-monster depth-banded
  bestiary (slow/fast/erratic traits), bump combat, ×1.7 XP curve,
  auto-equip gear, tonics, 1 HP/10-turn regen.
- Discovery: turn-based cabinets need no in-game restart — fire `onScore`
  on death and GamePlayer's RUN OVER panel remounts a fresh engine.
- Vi keys + 80 ms input throttle (held keys walk, don't sprint); touch
  D-pad with hold-repeat on `pointer: coarse` only.

**Shipped #3: Trailbound** (`public/games/trailbound.html`, **Track B** per
the catalog — first Track-B cabinet since Flap Hero, dev-hosted). Oregon
Trail homage with fully original geography (Split Creek → Golden Valley,
1,120 mi — zero MECC names/assets, invented forts & rivers).

- Day-tick travel loop (640 ms auto-days while "SET OUT"), pace × rations ×
  weather math, region-based weather (mountains after mile 640), party of
  five with per-member HP.
- Choice-modal events (trail fever/axle/riders = decisions; berries/
  salvage/snakes = flavor), fort trading posts, river crossings
  (ford-risk-by-depth / ferry / wait-for-lower-water), and a
  stop-the-marker hunt minigame (perfect center = `sharp-eye`).
- Survivor score: survivors·500 + health·2 + supplies + speed bonus; total
  party death submits miles·2 instead. Cap 10k.
- Art: journey panorama that **pans with trail progress** (whole 1,120 mi
  mapped across one generated landscape) + magenta-keyed wagon sprite
  (chroma-keyed at runtime — data URIs aren't origin-tainted even in the
  sandbox, the documented trick). Final file 4.48 MB, under the 5 MB cap.
- Gotcha hit: `games.era` is CHECK-constrained (no "Amiga/DOS" combo —
  it's `Amiga` or `DOS`), and **teaser rows already exist as
  `coming_soon`** for lineup games (Trailbound's row, lineup entry, and key
  art slot all pre-existed) — UPDATE, don't INSERT, and check
  `launch-lineup.ts` before adding entries.

**State for session 13:** THREE unplaytested cabinets now (Munch Maze,
Rune & Ruin, Trailbound) — a feel-check pass is overdue before the pile
grows. Balance knobs: Munch Maze top of `engine.ts`, Rune & Ruin Tuning
block + `content.ts`, Trailbound's PACES/RATIONS/event weights near the top
of its `<script>`. Then more Phase 6 (spec order: Hyper Circuit → Starfall
→ Run 'n Gunner → flagship trio; more Track-B catalog picks fair game too).
Pipeline live-test + Phase 5 chat still deferred.

## Session 13 — Starfall Squadron 🚀 + the asset diet

**User mandates (both recorded in AI_RULES):**
1. **Game queue reordered:** Starfall Squadron → Rockbuster → Boulder Rush
   → Hyper Circuit (overrides the spec's Hyper-Circuit-first order).
2. **Asset diet:** 4–5 MB per game is too heavy for the web. In-game art
   must be light — the fix that actually works with our PNG-only generator
   is prompting for **flat solid colors with NO paper grain/noise/
   gradients** (noise is what defeats PNG compression). Starfall's two
   sheets landed at **1.18 MB total** vs Munch Maze's 4.3 MB and
   Trailbound's 4.5 MB inline payload. Grain stays on key-art tiles only.

**Shipped #4: Starfall Squadron** (`src/games/starfall-squadron/`, Track A,
Arcade shelf, 7 achievements) — the Galaga homage and the second sprite-
pipeline cabinet.

- 40-enemy formation (4 captors / 16 warriors / 20 drones) with global
  sway + breathe; staggered bezier entries that blend into live slot
  positions over the last 18% of the path.
- Dive scheduler scales with wave (interval 2.1s→0.55s, 1→4 simultaneous
  divers); divers fire aimed shots at path thresholds; challenge waves
  every 4th (3 trains × 8, no return fire, perfect = +3000).
- **The capture mechanic:** captors beam-dive to mid-screen, tractor cone
  pulses, caught fighter tweens up and docks on the captor. Kill that
  captor *mid-dive* → the fighter glides back down and docks → dual
  fighter (4 shots, wider hitbox). Kill it in formation → fighter lost.
  Beam hit while dual just strips the dual (generous on purpose).
- Kill chains (<1.3 s apart): ×2 points at 5, ×3 at 10 — feeds Hot Streak /
  Unbroken achievements.
- Two sheets only (ships.png 730 KB, fx.png 447 KB), sliced by the reused
  Munch Maze gap-slicer. Starfield = instanced star sparkle sprite at
  varied scale/alpha (transforms, not drawn dots). Beam cone = generated
  sprite stretched to the player row with pulsing alpha.
- Engine detail: wave-clear breather runs on engine time, not
  `setTimeout` — pause-safe.

**State for session 14:** FOUR unplaytested cabinets (add Starfall).
Queue next: **Rockbuster** (B, Arcade, Asteroids homage) → Boulder Rush
(B, DOS) → Hyper Circuit (A, SNES, Mode-7 showpiece). Track-B builds must
respect the asset diet — flat sprites, small sheets, no fat panoramas.
Pipeline live-test + Phase 5 chat still deferred.

## Session 14 — Rockbuster ☄ (first Track-B on the asset diet)

**Shipped #5: Rockbuster** (`public/games/rockbuster.html`, Track B,
Arcade shelf, 7 achievements) — the Asteroids homage, dev-hosted like
Flap Hero/Trailbound, published via SQL (teaser row UPDATEd, not
inserted).

- **Asset diet proof for Track B:** two flat sheets (ships/fx 436 KB,
  rocks 514 KB) inlined as data URIs → **1.26 MB total HTML** vs
  Trailbound's 4.48 MB. Sheets prompted flat-solid-color/no-grain on
  magenta; runtime chroma-key + gap-based column slicing with
  equal-column fallback + per-sprite bbox trim (the Munch Maze recipe,
  rewritten inline for the sandbox).
- **Instancing everywhere:** ONE rock sheet (3 variants) drawn at 3
  scales for L/M/S; saucer sprite at 2 scales for big/small; the spark
  sprite quadruple-duties as starfield, explosion debris, saucer bullets,
  and hyperspace flash. 5 + 3 sprites render the whole game.
- Classic loop: wraparound physics, rocks split L→2M→4S (20/50/100 pts),
  max-4 bullets with ship-velocity inheritance, big saucer (200, random
  fire) vs small saucer (1000, aimed with error shrinking as score
  grows), Shift/H hyperspace with 14% jump-death risk, extra ship every
  10k, safe-spot respawn check. Fields grow 4→11 rocks, speed scales
  with field number. Balance knobs in `TUNE` at the top of the script.
- Touch: on-screen pads (rotate/thrust/fire/hyper) shown via
  `pointer: coarse`; tap-to-start; auto-pause on tab hide; M mute;
  WebAudio synth (fire blip, filtered-noise booms by size, thrust
  rumble loop, two-tone saucer warble, extra-life jingle).
- Achievement slugs (seeded + fired): `first-blast`, `clean-sweep`,
  `saucer-down`, `dead-eye`, `untouchable`, `deep-space` (field 5),
  `rock-legend` (15k). One `ARCADE_SCORE` per run on game over with
  stats (field, rocks_busted, saucers_downed, accuracy).

**State for session 15:** FIVE unplaytested cabinets. Queue next:
**Boulder Rush** (B, DOS, Boulder Dash homage) → Hyper Circuit (A, SNES).
Pipeline live-test + Phase 5 chat still deferred.

## Session 15 — Boulder Rush ⛏ (second Track-B diet cabinet)

**Shipped #6: Boulder Rush** (`public/games/boulder-rush.html`, Track B,
DOS shelf, 7 achievements) — the Boulder Dash homage, dev-hosted,
published via SQL (teaser row UPDATEd; key art already existed from the
session-3 lineup batch and was kept).

- **1.43 MB total** on the asset diet: two flat sheets (tiles 558 KB /
  actors 543 KB) inlined as data URIs, magenta-keyed + gap-sliced with
  the Rockbuster recipe. Dirt tile variety via mirrored transforms on
  alternate cells — one frame does the whole cave.
- **Procedural caves instead of handcrafted layouts** (also IP hygiene —
  zero First Star level data): 40×22 grid, steel border, random brick
  segments, carved pockets, 5×3 critter chambers, boulders/gems scattered
  on remaining dirt, quota = 62% of placed gems, exit hatch replaces a
  far border cell. Difficulty scales to cave 10 (quota 10+2n, time
  135−5n, density up, more bugs). Death regenerates the same cave fresh —
  no stuck states carry over; R self-detonates (costs a life) as the
  explicit anti-softlock valve.
- **Classic BD physics preserved:** single top-down scan with `moved`
  flags, 8 ticks/s, 1-cell-per-tick falls, rounded-surface rolling
  (boulder/gem/brick), falling-only kills, player-supported boulders
  (dig-under escape), 55%/tick pushes, Shift-grab digging. Wall-follower
  bugs: gnats turn left / beetles turn right; touch = detonation;
  crushed beetles rain 3×3 gems (the score farm that feeds `gem-hoard`).
- Economy: gems 15/30 (pre/post quota), bugs 50, clear bonus 2×seconds
  left, extra life per 2k (max 6), cap 250k. `swift-pick` retuned from
  30→60 spare seconds mid-session (30 was near-automatic on cave 1's
  130 s clock). `rush-legend` 7,500 ≈ 10+ caves or beetle farming.
- Slugs seeded + fired: `first-spark`, `daylight`, `bug-squasher`,
  `gem-hoard`, `swift-pick`, `deep-digger`, `rush-legend`.

**State for session 16:** SIX unplaytested cabinets — the feel-check pass
is now seriously overdue. Queue next: **Hyper Circuit** (A, SNES, Mode-7
showpiece) → Run 'n Gunner → flagship trio. Pipeline live-test + Phase 5
chat still deferred.

## Session 16 — Hyper Circuit 🏁 (Track A, the mode-7 showpiece, stand-in art)

F-Zero homage grand prix at `src/games/hyper-circuit/`: three original
circuits, four rivals, shield economy (boost spends, rails and bumps
drain, pit strip refills, zero = blowout DNF), session ghost of your best
lap replayed translucent at 30 Hz. Registered in the registry but the DB
row stays `coming_soon`: Zo image generation was down all session, so
every sprite is a borrowed Starfall/Munch Maze sheet behind a
`// STAND-IN ART:` comment, and publishing waits on the real art set.

- **Renderer is the flagship piece:** per-pixel mode-7 ground sampler
  (precomputed row depths, incremental world walk, fog blend, reused
  ImageData, zero per-frame allocation) over a ground texture composed
  once per circuit from the same centerline table the physics use. Flat
  road/terrain fills ride the Munch Maze level-geometry exception;
  everything else is stamped sprite transforms.
- **Geometry lessons paid for in blood:** uniform Catmull-Rom cusps on
  unevenly spaced control points (a designed 145-radius hairpin measured
  curv·hw 2.47), so courses run centripetal knots, and curvature is
  Menger on a 96-unit chord because short chords measure spline ripple,
  not corner radius. A circle-of-known-radius probe separated the
  measurement bug from a real geometry bug.
- **Balance found by harness, felt in browser:** brake now beats an
  active boost burn (before that, a burn carried into the hairpin was an
  unavoidable 6-hit rail grind), and the rival rubber band tightened from
  1.06 to 1.03 overspeed because 1.06 glued the pack to the player and
  bled shield through bumps. Terrace Canyon widened 54→58 and rail base
  cost 4→3 after the ace bot kept dying there. `boost-artist` relaxed
  6→5 clean boosts (6 demanded perfect play in a ~33 s race).
- **Proof:** `node scripts/harness/hyper-circuit.mjs` (committed) checks
  geometry validity, an ace bot winning circuit 1 and finishing the GP at
  18,546 of the 40k cap with every achievement, and a cruiser bot proving
  `clean-circuit`. Browser playtest via the new dev lever: full GP driven
  by a console autopilot through the real key handlers, all 7 slugs
  logged, one score payload, pause/mute/touch overlay verified, DNF path
  exercised, boost flame and speed streaks retuned brighter after the
  first pass looked timid.
- **New permanent lever:** `/dev/:slug` (DEV builds only) mounts any
  registry cabinet with console-log stubs, plus `window.__hc` exposes the
  engine for autopilot playtests. Future Track-A cabinets get browser
  playtests before their rows publish.
- Slugs seeded (via `db/seed-hyper-circuit.sql`, teaser row UPDATE):
  `first-finish`, `front-runner`, `clean-circuit`, `ghost-chaser`,
  `boost-artist`, `grand-circuit`, `circuit-legend`.

**State for session 17:** SEVEN cabinets await the human feel-check pass.
Queue next: **Run 'n Gunner** → flagship trio. Hyper Circuit needs art
regeneration + row publish when Zo is back. Pipeline live-test + Phase 5
chat still deferred.

## Session 16 addendum — platform, pipeline, and review (orchestrator)

**Rename:** the site is LLM Arcade (llmarcade.fun) everywhere a player
looks: wordmark, alt text, FAQ, title, OG/canonical meta, CSV export,
doc headers. Old DEVLOG entries keep the Neon Arcade name.

**CI/CD proven:** `pnpm check` (lint + typecheck + build) is the gate,
enforced by `.githooks/pre-push` and mirrored in
`.github/workflows/ci.yml`. Hosted Actions runs green on this repo
(the old billing assumption was wrong). Push → CI → Vercel →
llmarcade.fun verified by playing Rockbuster live as a guest.

**Four-angle adversarial review** (security, platform, Track A games,
Track B games), all confirmed findings fixed and verified in the real
runtime: Munch Maze level-clear softlock (regression probe committed at
`scripts/harness/munch-maze-clear-race.ts`), one-ARCADE_SCORE-per-run
guard in GamePlayer, mute-state desync in all three Track A cabinets,
Starfall breather bullet freeze, Rockbuster saucer-drone leak,
Trailbound hidden-tab travel, pad multi-touch releases, Settings
username race, admin approval now invalidates single-game queries.
"Sunforged Blade" renamed Sunsteel Blade (branding ban). Two findings
need decisions, not code: uploaded HTML is publicly reachable in
Storage before review (fix is a private bucket + signed URLs), and the
eslint gate now exempts generated shadcn ui files.

**Trailbound diet:** 4.48 MB → 1.17 MB with zero gameplay change
(panorama quantized, wagon pre-keyed at build time). New art for it,
and all new cabinet art, is blocked: Zo media generation is down with
`media_billing_target_missing`, a Zo-subscription line item only the
user can restore via Zo support.

**TypeStorm (B, `public/games/typestorm.html`, 8 ach)** built as the
text-shelf typing cabinet, 36 KB, simulator-tuned, all eight
achievements earned in one live run. It is deliberately NOT seeded in
the DB: it will be the first real submission through the upload wizard
and admin queue, which creates its rows via the approval RPC. Blocked
until the user signs in on llmarcade.fun in the driven browser.

**DB:** Hyper Circuit teaser row updated (cap 40k, coming_soon) and its
7 achievements seeded through the Supabase dashboard SQL editor.

## Session 17 — Run 'n Gunner 🔫 (Track A, run-and-gun, stand-in art)

- **Run 'n Gunner** (A, `src/games/run-n-gunner/`, 7 ach): Contra-homage
  side scroller, fully original. Three chunk-built stages (Canyon Road,
  Scrap Ramparts, Dynamo Core), forward-only camera, runner/turret/lobber/
  supply-drone enemies, six parameterized bosses (mid + end per stage),
  three weapon crates (FAN spread, RAKER auto, SLUG piercing), drop-through
  platforms, checkpoint respawns, 3 HP × 3 lives with i-frames. Social
  hook: a full clear without losing a life doubles the run score and earns
  `one-life-run`. Cap 100k, `TUNE` in `stages.ts`.
- **Fairness rules found by the harness, kept for humans:** enemies aim at
  the standing center at the player's last grounded height (a jump is a
  real dodge, nothing tracks you mid-air), boss volleys keep 1.25 s of
  daylight between them, bosses never fire mid-charge, and the boss patrol
  floor is `arenaX + 220` so holding distance can't corner you on the
  camera wall. Each rule closed a repeatable death the trace bots hit.
- **Beatability harness** `node scripts/harness/run-n-gunner.mjs`: a grunt
  bot (late dodges) and an ace bot both full-clear; the ace proves the
  one-life run and all 7 slugs; cap never exceeded; 12/12 PASS after the
  aim fix. Browser playtest on `/dev/run-n-gunner` via the console
  autopilot: victory at 33.7k, five slugs logged live, one score payload,
  pause/mute/touch pads/drop-through verified; bolt draw size retuned
  after the first pass rendered shots as giant capsules.
- **STAND-IN ART** (Zo still down): borrowed Starfall ships/fx + Munch
  Maze items sheets, every load site tagged `// STAND-IN ART:`. Final
  sheets to generate: gunner.png (3), foes.png (5), fx.png (5),
  pickups.png (3). Row seeded `coming_soon` via `db/seed-run-n-gunner.sql`
  (INSERT ... ON CONFLICT — no teaser row exists for this slug).

## Session 18 — Hyper Circuit original art + publication

- Replaced every borrowed Hyper Circuit sprite with four generated original
  flat-color assets: five angular racing craft, four warm effects, three
  track stamps, and a sparse desert-scrub tile. The magenta sheets were
  recomposed with deterministic gutters, palette-quantized, and stripped to
  18,302 bytes total (1.75% of the 1 MiB cabinet budget).
- The runtime gap-slicer found exactly 5/4/3 frames. The beatability harness
  stayed PASS and `pnpm check` stayed green. A real keyboard browser run on
  `/dev/hyper-circuit` reached racing speed, used steering and boost, and
  ended in a rail-hit DNF; the mid-play review showed a cohesive warm
  terracotta/olive set with clean keying and no clipart mismatch.
- Hyper Circuit shipped atomically, deployed through Vercel, and was opened
  to guests with `db/publish-hyper-circuit.sql`; the production guest run
  was played through game over and screenshotted before Run 'n Gunner work
  began.

## Session 18 — Run 'n Gunner original art + publication

- Replaced all borrowed cabinet art with an original three-pose gunner,
  five machine foes, five combat effects, three weapon crates, and a new
  square canyon key-art tile. The four magenta sheets were manually
  recomposed into equal cells, palette-quantized, and stripped; the runtime
  slicer resolves exactly 3/5/5/3 frames.
- In-game sheets total 9,950 bytes and the 768 px key art is 320,084 bytes:
  330,034 bytes total, or 31.47% of the 1 MiB cabinet budget. The player and
  foes now mirror as side-view sprites; engine, stages, scoring, collision,
  and balance code did not change.
- Both cabinet harnesses print PASS and `pnpm check` is green. Real keyboard
  play on `/dev/run-n-gunner` exercised movement, jumping, firing, damage,
  and enemies; the generated set stayed legible and cohesive at cabinet
  scale, with clean chroma keying and no clipart clash.
- Run 'n Gunner shipped in its own commit after Hyper Circuit was already
  live, deployed through Vercel, and was opened to guests with
  `db/publish-run-n-gunner.sql`; a fresh guest run reached game over on the
  production route and was screenshotted.

## Session 19 — Protected dev/prod delivery workflow

- Replaced direct-to-main delivery with a two-stage branch model: game
  feature branches start from `dev` and merge by green PR; releases promote
  `dev` to `prod` through a second green PR. Legacy `main` is frozen.
- Expanded the single CI contract to `pnpm run ci`: lint, typecheck,
  production build, Hyper Circuit harness, and Run 'n Gunner harness. The
  local pre-push hook and GitHub Actions run the same command.
- Added repeatable GitHub protection configuration with strict required
  checks, pull-request-only changes, linear history, conversation
  resolution, no force pushes/deletions, and admin enforcement. The target
  Vercel production branch is `prod`, but that external setting remains a
  release gate: the local Vercel session is logged out, and GitHub's
  deployment records confirm Vercel still ignores `dev` and `prod` pushes.
- Visual acceptance is an explicit gate, not something CI can infer:
  changed cabinets must be keyboard-played at `/dev/<slug>` and checked for
  asset failures, frame clipping, sprite overlap, animation jank, console
  errors, and palette cohesion before promotion.

## Session 19 — Hyper Circuit animation quality pass

- Kept the five original craft sprites and made their motion stateful:
  damped player steering bank, track-heading rival bank, independent hover
  and thruster phases, capped near-camera rival scale, and animated cruise
  and boost flames. The previously unused shield asset now pulses behind
  the craft during boosts and low-shield warnings.
- Moved every craft/flame composition through one anchored renderer. The
  first browser pass exposed a boost flame crossing the canvas bottom; the
  player anchor moved up and the second pass showed the full effect with no
  edge clipping or sprite distortion.
- Fixed the cabinet canvas itself after mobile proof found the 400×260
  render stretched into a 342×362 box. Container-relative sizing now holds
  1.5385 exactly on desktop and 390 px mobile, with no horizontal overflow.
- Real keyboard steering/boost proof stayed in the racing phase with all
  four rivals rendered. A 120-frame stress sample measured 6.95 ms average,
  7.3 ms p95, 7.9 ms max, and zero frames over 25 ms; the Hyper harness and
  TypeScript gate remained green without physics or balance changes.

## Session 19 — Run 'n Gunner animation quality pass

- Generated `foes-motion.png`, a flat-color magenta-keyed companion row with
  alternate poses for the existing runner, turret, lobber, drone, and boss.
  The source prompt preserved the original silhouettes and rust/olive/cream
  palette while asking for stride, recoil, brace, rotor, and cannon motion.
  Cleanup left exactly five gap-sliced frames with no detached fragments.
- Paired each base foe with its alternate at role-specific frame rates. The
  gunner's existing run and jump poses now use the same stable foot anchor;
  grounded foes and bosses cannot sink, hop, or clip through the floor when
  differently proportioned frames alternate. Pickup sway, orb pulse, muzzle
  recoil, and restrained airborne lean add feedback without changing rules.
- Real keyboard play exercised movement, jumping, firing, damage, and enemy
  encounters. Controlled side-by-side staging of all five foe classes showed
  fixed ground contact and separated silhouettes. A 120-frame move-and-fire
  sample measured 6.88 ms average, 7.4 ms p95, 7.7 ms max, and zero frames
  over 25 ms, with no browser errors or missing assets.
- Fixed the same mobile canvas stretch found in Hyper Circuit. The 640x360
  logical frame now renders at 832x468 desktop and 342x192.375 at 390 px
  mobile width, both exactly 16:9 with no overflow. The new 3,005-byte sheet
  brings in-game art to 12,955 bytes and total cabinet art to 333,039 bytes,
  31.76% of the 1 MiB budget. No engine, stage, collision, score, or balance
  code changed.

## Session 23 — Lastwatch phase 2: the whole game, headless

- Built the complete Lastwatch simulation in `src/games/lastwatch/`: a
  DOM-free 60 Hz deterministic engine (seeded mulberry32, event queue,
  relative imports) covering movement, three class kits, five weapons per
  class with quality tiers, armor, consumables, the five-district hold
  with convex-room portal pathing, twelve Gloam types across three
  intelligence tiers with engine-level coordination, four milestone
  bosses, the valor economy, downs and revives, difficulty levels,
  scoring, and all twelve achievements.
- `scripts/harness/lastwatch.mjs` proves the phase 2 gate and now runs in
  `pnpm test:games`: determinism by event-log hash, an ace duo reaching
  wave 22 on Long Watch, casual floors at all three difficulties on all
  three classes (nine runs, every one surviving the full 300 s window),
  a do-nothing loss, exact kit arithmetic, coordination and raid stages,
  five partner behaviors, economy and difficulty arithmetic, district
  effects, the flood cap, and 12/12 achievements firing in simulation.
- The harness earned its keep before any renderer exists. It caught the
  knight partner's heavy swing never releasing (zero melee damage all
  run), the Shepherd besieging unkillably from outside the walls, lone
  hexers and slit-camping lobbers softlocking waves, boss caches
  auto-claiming before the player could choose, and a gear ladder that
  could strand a class on its starting weapon for ten waves. Each fix is
  an engine rule now: bosses present themselves, artillery presses in,
  no walker outruns a sprinting archer, guaranteed rack slots never
  offer sidegrades, and an idle leftover horde retreats instead of
  freezing the night.
- Calibration replaced guesses per the GDD's (cal) contract: watch-legend
  landed at 20,000 (sloppy ceiling 1,782, skilled floor 46,438), the wave
  budget quadratic settled at 2.2 -> 2.0, concurrency capped at 32, and
  characters catch their breath (30% of missing HP) when the horn quiets.

## Session 23 — Lastwatch phases 3 and 4, and the first live playtest

- Phase 3: the 3D realm on three.js 0.185.1 (pinned exact, release well
  past the 72-hour rule). Fire-lit warm night from the sim's own room
  data, a rippling apocalyptic sky shader with a low ivory moon, an
  instanced 17-type horde with ember eyes, rigid-part hero figures,
  runtime stone/plank/cobble textures, tracer-free flying arrows,
  elemental spell glows, splinters, death presentations, and the DOM
  HUD with barks, boss bars, ledger, and command wheel. Measured on the
  dev machine: 1.2 ms average, 2.6 ms max render at near-1080p.
- Phase 4: the synthesized score and full SFX in WebAudio, no files.
  Layered siege bed keyed to the wave, ledger motif, answering horn,
  per-class footsteps, ducking. Mixed low under the action by direction.
- Jeff played mid-build and his findings drove a round of rulings:
  physical rebuildable barricades, visible board destruction, surface
  texture, arrows as arrows with a first-person draw, elemental magic,
  and a real sword-swing arc. All applied and re-proven; the harness
  ace gate recalibrated to the Coalhide milestone (observed band 15 to
  22) with the wave-20 trigger staged.
- Ship prep: `db/seed-lastwatch.sql` (12 achievements, cap 5,000,000,
  upsert-safe) and `db/publish-lastwatch.sql` as files only, GDD carried
  onto this branch with a revision 3 record. Key art is blocked on the
  image-generation outage (`media_identity_missing`) and stays the one
  missing deliverable; the row stays coming_soon.

## Session 21 — Game stage becomes the page hero (desktop)

- The play stage was capped at a fixed 520 px and shared its row with a
  300 px sidebar, so on any desktop monitor the cabinet rendered small and
  off-center. GamePlayer now scales to `min(74vh, 820px)` at the `lg`
  breakpoint, GameDetail moves the player above the meta/sidebar grid at
  full `max-w-7xl` width, and DevGame gets the same treatment.
- Measured at 1440x900: the stage grew from about 800x520 (left-aligned)
  to 1232x666 centered, and Hyper Circuit's canvas from about 740x480 to
  935x608. Mobile and tablet layouts are unchanged; only `lg:` rules were
  added.

## Session 21 — Brickstorm 🧱 (Track A, brick breaker, Matter.js)

- **Brickstorm** (A, `src/games/brickstorm/`, 7 ach): brick breaker across
  three boards (Pottery Workshop, Olive Greenhouse, Terracotta Kiln) built
  from the finished session-20 art pack. Matter.js 0.20.0 (pinned, first
  physics dependency) drives ball contacts at a fixed 120 Hz substep;
  everything above it (damage, chains, drops, boards, scoring) is plain
  seeded state, so the node harness replays the exact simulation. Six brick
  materials with engine-owned hp (tile/glass 1, plaster/mosaic 2, firebrick
  3, basalt 4) map hp to the sheet's four damage rows. Eight powerups draw
  from a reshuffled bag so variety is guaranteed: expand, split, slow, fire,
  shield, sticky, extra life, x2. Score cap 50,000; `storm-legend` at 12,000.
- **Paddle deflection is the whole game feel:** the bounce angle comes from
  hit offset with a 62-degree clamp and a 12 percent minimum deflection,
  because a dead-center return loops forever (the ace bot proved it by
  stalling 900 simulated seconds). Matter's velocity unit is px per 1/60 s
  regardless of substep, so one `toMatterSpeed` helper owns the conversion.
- **Review pass caught four bugs before browser proof:** the expand powerup
  grew the visual paddle but never the collision body (fixed with
  `Matter.Body.scale` plus a harness proof), ball spin and streak frames
  shared one normalization canvas so the ball shrank at speed, powerup
  icon/pulse pairs normalized in separate families, and auto-pause fired on
  the victory screen.
- **Chroma despill:** the shared soft-fringe rule kept anti-aliased magenta
  pixels at partial alpha, which read as a purple halo on the dark playfield
  panel and turned the crack/debris sprites into purple spider legs (banned
  palette). The Brickstorm slicer now subtracts the magenta component
  (min(r,b) above g) instead; a playfield readback counts zero
  magenta-leaning pixels and the crack overlay reads charcoal with ember
  tips. Worth porting if any other cabinet shows purple fringe on dark
  ground.
- **Harness** `node scripts/harness/brickstorm.mjs` (in `test:games`): ace
  bot full-clears at 15,020 with zero lives lost and all seven slugs; grunt
  clears board 1; idle bot proves the loss path; two same-seed runs match
  exactly; edge proofs cover expanded-paddle contact, corner speed, double
  destroys in one substep, multiball drain, 60 s max-speed containment,
  serve reset, board handover, chain reset, and the score cap under forced
  multi.
- **Headless browser proof** (pane hidden, so rAF was simulated by stepping
  the real engine/render modules via dynamic import): all seven assets 200,
  zero console errors, engine step plus full 2x draw 0.33 ms avg / 1.3 ms
  max over 120 frames, canvas exactly 16:9 at desktop and 375 px mobile
  with no overflow, and captured frames for all three boards, multiball
  with expanded paddle, and the board-clear badge moment. Human keyboard
  play on `/dev/brickstorm` still pending Jeff's approval session.
- Row seeded via `db/seed-brickstorm.sql` (upsert; a teaser row exists for
  this slug), publish flip in `db/publish-brickstorm.sql`. Neither has been
  run against Supabase yet.

## Session 21 — Gem Columns 💎 (Track A, falling-triad puzzle)

- **Gem Columns** (A, `src/games/gem-columns/`, 7 ach): falling-triad puzzle
  over the session-20 art pack. Three wells (Artisan Foundry, Conservatory,
  Archaeological Archive), each drawing six of the ten authored gem
  identities; matches run horizontal, vertical, and both diagonals with
  cascades. One `Int8Array` grid (3 hidden spawn rows + 13 visible), every
  rule a pure function (`simulateDrop`, `findMatches`, `applyGravity`) shared
  verbatim by the harness ace bot, seeded PRNG, framework-free.
- **Economy depth pass (review finding):** the first build's spread between a
  bare finish (3,885 floor) and a perfect run (4,140) was 6 percent, which
  flattens the leaderboard, and gem-legend at 3,500 fired below the victory
  floor. Now chains pay x3 then x6, cells past three in one step earn +20
  each, and each well pays a speed bonus of 8/s under a 90 s par capped at
  600. Ace seed spread became 5,996 to 6,159 and gem-legend sits at 5,000:
  finishing alone cannot reach it, speed and cascades can.
- **Render polish from headless frames:** next-triad preview laid out
  horizontally to match the authored three-slot frame, score digits in ink on
  the cream plaque band, danger meter clamped at 0 FREE, and the falling
  piece clipped to a 44 px well-mouth window so spawning gems no longer
  float over the surround's crown art. The Brickstorm magenta despill is
  ported; a full-canvas spill scan counts zero magenta-leaning pixels.
- **Harness** `node scripts/harness/gem-columns.mjs` (in `test:games`):
  greedy ace victory on six seeds via the engine's own `simulateDrop`,
  stacker loss path, same-seed determinism, and staged proofs for diagonal
  matches, overlap counted once plus the big-clear bonus, three-step cascade
  multipliers, spawn blocking, danger-dancer, and the 60,000 cap.
- Headless browser proof: assets 200, zero console errors, engine step plus
  full draw 0.13 ms avg / 0.6 ms max, frames captured for all three wells.
  Seed row era corrected to Genesis to match `launch-lineup.ts`. Human play
  on `/dev/gem-columns` still pending approval. Seed/publish SQL not run.
- Post-playtest redesign from Jeff's feedback: the cabinet widened from
  720x540 to 960x540 so the canvas fills the stage (210 px HUD bands plus
  the 540 px environment exactly), the next-triad gems now sit on the
  frame's measured ring-slot centers (the authored triplet is right of the
  trimmed bbox center: fractions 0.352/0.636/0.909), the falling piece
  clips to the well mouth, and the danger state lost its mid-board flashing
  sprite and "0 FREE" text in favor of column chevrons plus the meter icon.

## Session 21 — Sky Defense 🛡️ (Track A, interception)

- **Sky Defense** (A, `src/games/sky-defense/`, 7 ach): interception game
  across the Desert Relay, River City, and Mountain Observatory. Eight
  fictional threat families (the manifest's vocabulary only), an
  eight-bearing battery, bursts that kill only while growing, and ember
  mines that chain. The organizing structure is the burst group: one shot
  opens a group, its burst and every chained detonation credit it, and it
  settles when nothing in it can still kill, so multi-kill scoring is a
  property of the data.
- Region health (100, +30 repair between regions) drives the horizon art
  tiers at 67/34 and the building damage states; zero regional damage earns
  `perfect-sky`. Accuracy at or above 80 percent pays 400 per region, so
  balloon decoys are a real economy. `defense-legend` is 11,500, calibrated
  against a 24-seed ace floor of 12,610 and a degraded-aim bot that tops
  out at 11,220: a scraped win cannot reach it.
- The desert horizon sheet is authored as 3 rows of 360x40, not the 3
  columns its manifest claims; the corrected rects live in `sprites.ts`
  (seam analysis confirmed y=40/y=80) and the manifest stays untouched.
  The launch-lineup alt text for this slug described real weapons and now
  uses the fictional vocabulary.
- **Harness** `node scripts/harness/sky-defense.mjs` (in `test:games`):
  lead-aiming ace wins all six seeds (spread 12,680 to 13,880), a no-lead
  sloppy bot loses, same-seed determinism, and staged proofs for burst
  timing, ember chains crediting one group, health tiers, the ammo cycle,
  zero-damage balloons, the accuracy gate, and the cap.
- Headless-built; browser play on `/dev/sky-defense` pending, and the
  burst-growth-versus-skiff-speed lead requirement is the difficulty knob
  to feel out (`TUNE.burstGrow`).
- Review pass: props-ui.png diverges from its manifest past cell 4 (six
  building states, weather shifted one cell, radar chrome where the manifest
  claims reticle/cursor cells, two decorative leftovers). The slicer now
  names the true cells, erases six measured stray sub-motifs after keying,
  damaged bridges and observatories use their own authored frames, and the
  aiming reticle comes from the effects sheet's ring cell.

## Session 21 — Kickflip City 🛹 (Track A, skate lines, Matter.js)

- **Kickflip City** (A, `src/games/kickflip-city/`, 7 ach): three districts
  on 75 s clocks, crouch-loaded ollies, flip/grab tricks as authored-pose
  transforms (the sheet ships four states per facing, not the wishlist
  twelve), rail grinds with a balance meter, and line scoring that banks on
  a 1.2 s settle. A bail voids the unbanked line and six seconds.
- Anti-spam economy from review: plain ollies pay but never grow the
  multiplier, repeated moves in one line decay to a 0.4 floor, and
  city-legend recalibrated to 9,000 against ace 11,170..14,185 versus a
  never-links plodder ceiling of 5,280.
- Live-review renders: mirror-tiled district panorama (the art has no seam
  match), a pavement face with dimmed art below instead of a dead ink slab,
  street life stepped off the play lane, ground-anchored parallax only, and
  chip-backed clock/line readouts. Three engine findings recorded for the
  next Matter cabinet: own the forward speed instead of reading vx back,
  ground from contact normals not bounding boxes, and the normal points at
  the skater (y -1 on supports).

## Session 21 — The Undervault 🕯️ (Track A flagship, turn-based expedition)

- **The Undervault** (A, `src/games/the-undervault/`, 7 ach): five seeded
  depths behind their surround art, typography floor with sprite actors,
  eleven monster families with traits, five gimmick bosses, four playable
  portraits, relics, statuses, traps, a merchant, and event cards. Turn
  contract follows Rune & Ruin; a 20-seed harness sweep proves every floor
  reaches its boss, stair, and items with keys outside their locks.
- The pack's manifest is wrong in three ways the pixels settled: gutters
  were punched into a continuous frieze (cells straddle them; the slicer
  closes gutters and cuts by measured bands), eleven families ship rather
  than twelve (no vault leech), and seven portraits rather than eight.
- vault-legend is 6,000: no failed harness run reaches it (best loss
  3,975) and every clear passes it (lowest win 6,902). Live-review polish:
  taller monster draws, bigger player token, ink underlay beneath the
  region-panel captions, and the portrait chooser no longer auto-pauses
  into an unclickable state when the tab hides.

## Session 24 — Lastwatch answers the second playtest

- Jeff's second live playtest ruled: the knight partner must fight the
  horde at the boarded doors, melee swings must read as swordplay, and
  the game grows visible gear, per-weapon animations, per-type enemy
  looks, and a pickup-and-equip inventory. Every class keeps a melee
  backup (knight is melee, archer has the dagger, the mage gets a staff
  strike ticket).
- Root cause of the idle knight: the partner's melee target filter
  skipped every exterior unit, while sight and reach already passed
  standing boards for all weapons. The fix went through a ten-angle
  adversarial review that killed its own first draft. The radial
  door-radius admission accepted units the LOS segment math could
  never let a swing reach, the unbounded chew shortcut let the knight
  chase board-eaters into the open field, and a rampart-positioned
  partner live-locked swinging across the 4 m drop (proven by probe:
  20 s of swings, zero damage, boards 300 to 124).
- The reviewed shape: exterior units are melee targets only while
  pressing a hold door (inside the door span, within blade reach of
  its plane), the partner defends from an explicit stand point just
  inside the door and never paths out of the hold, and chew priority
  is an additive bonus so board-eaters jump their queue without
  outranking bosses. Staged proofs: yard chewers die in 3.5 s with the
  boards at 260/300 and the partner never leaving the hold, and the
  rampart knight descends to land real hits. Full harness PASS, 12/12
  achievements, with pack-breaker now staged deterministically instead
  of riding ace-run luck.
- Light swings rebuilt as alternating level cuts with an anticipation
  tell, matching the sim's horizontal hit arc. Heavies keep the
  wound-up overhead chop. The review forced three corrections: the sim
  now stamps `lastAttackHeavy` at swing time (the view had inferred
  heaviness from `charging`, whose 0.15 s threshold sits 7x below the
  1.1 s heavy windup, so ordinary held clicks played the wrong
  animation), the active cut outranks a re-armed windup so held input
  cannot snap the pose mid-arc, and recovery eases over the cooldown
  actually left per weapon instead of a fixed 0.25 s the starting
  swords cut short. The forward lunge moved from the root to a torso
  lean after review showed it detached the figure from its shadow.
- The build-up is a ticket graph at docs/lastwatch-issues/: enemy
  visual identity, visible equipment, per-weapon animations,
  pickup-and-equip, mage staff strike, and renderer teardown for a
  restart leak the review found. Frontier 01, 02, 05, 06. PR #21 into
  dev carries all of it.
- Lesson recorded: never run two pushes back to back in one worktree.
  The pre-push ci gates collided over the same build outputs and the
  second push failed until rerun serially.

## Halloween 2026 theme (2026-10-30, `feature/halloween-2026`)

- Seasonal theme from the `halloween-website-edit` bundle, live until
  `2026-11-01T00:00:00-06:00`. An inline gate in `index.html` writes the
  stylesheet and boot script only before the cutoff, so after it the site
  makes no `/halloween/` requests and looks as before.
- Accent-only palette to respect the no purple, no blue rule: terra and
  primary become pumpkin `24 100% 36%` (4.71:1 on paper), olive becomes
  goblin green `135 45% 26%`, mustard becomes candy corn `38 95% 52%`.
  The paper background and ink stay.
- "machines." in the landing hero uses LAC Psychedelic Swirl and section
  headings use LAC Gothic Storybook. Body, nav, and buttons keep Inter and
  Bricolage. Jeff chose Swirl after a side-by-side comparison, noted here
  against the "no childish retro cosplay" rule.
- The theme stays off on `/game/*` and `/dev/*`: no palette, no critter,
  no webs, and the boo keyword is ignored. A 1 s pathname check covers SPA
  navigation. Verified in a browser on the built site.
- Cleanup due 2026-11-02: delete the head gate block in `index.html` and
  `public/halloween/`.


## Halloween 2026 theme removed (2026-11-01)

- The theme turned itself off at `2026-11-01T00:00:00-06:00`. This
  removes the head gate block from `index.html` and the
  `public/halloween/` folder. `index.html` matches its state before #31.


## Lastwatch partner reach from the defense stand (2026-11-03)

- The review on PR #21 found a live-lock at the arch. A Hexer backing a
  chewer was admitted as a target because it stood within reach of the
  door plane, and its priority kept it chosen, but no swing from the
  knight's stand inside the arch could reach it. A staged run left the
  chewer at full health while the boards fell to 256/300.
- An exterior unit a swing from the stand cannot reach now ranks below
  every unit one can. The partner still takes its stand for units near
  the plane, so it is in place before they close.
- The harness stages the case and proves the chewer dies, with the
  boards at 288/300. The ace duo deep run now reads twelve seeds
  (mean wave 15+, a best run past 20) because one seed's depth moved
  from 16 to 12 on this change while the twelve-seed mean rose from
  15.75 to 16.25.

## Lastwatch lone Hexer at the armory breach (2026-11-03)

- The review on PR #21 kept the seed-2026 floor of wave 15. Tracing that
  seed showed a stall, not a loss. A Hexer deals no structure damage, so
  with its flock dead it leans on the intact armory breach barricade
  forever. The knight waits at its yard anchor without line of sight to
  it, so the wave never ends and the run times out at wave 12.
- The stall came with this branch's partner changes. On dev's code no
  seed stalls. On this branch before the fix,
  4 of the 12 harness seeds stalled (7 of 12 before the reach ranking).
- pickTarget now keeps a door-pressed unit the partner cannot see when a
  swing from the door's stand reaches it, ranked below every unit it can
  see and reach. The knight walks to the armory stand and kills the Hexer.
- The harness stages the lone Hexer and restores the seed-2026 floor
  beside the twelve-seed mean and best-run gates. Seeds 2020 to 2031 now
  reach 15 22 22 16 22 15 15 21 15 15 15 22 (mean 17.92), with no stall.


## Cloudflare recovery implementation and isolated API preview (2026-11-08)

- Added D1/Worker and frontend paths for guest cards, optional Clerk accounts,
  scores/boards, progression, social features, submissions and admin review.
  Guest cards collect no email; new accounts retain the card's UUID and links.
  Public reads expose usernames rather than private email/provider names.
- Reconstructed 15 game rows and 110 achievement definitions from source;
  Run 'n Gunner remains playable as explicitly documented. Lastwatch retains
  its source playtest gate. Missing metadata is marked as new configuration,
  not recovered database content; old users/scores/uploads remain unrecovered.
- Local integration, frontend, engine and redirect checks passed. The new
  Arcade-only preview D1 and API Worker were deployed; configured cloud egress
  denied the live health check. Clerk browser callback setup and original
  Vercel preview access remain blocked. No production cutover or merge.
- Uploads retain 5 MB HTML/2 MB artwork limits using bounded immutable chunks
  and browser assembly. Old versions/award history survive review. No R2 or
  paid resource enabled. Browser/deployed CPU and complete live acceptance
  remain required before release; details in cloudflare-backend/CURRENT_STATUS.md.

## Arcade recovery acceptance follow-up (2026-11-08)

- Fixed account/session cache transitions and same-UUID guest upgrades. Queued
  score and achievement writes carry the originating player intent and reject
  a newly active player instead of moving the old run to that account.
- Fixed stale Clerk primary email, concurrent upload quotas, playtest role grants
  and competing submission reviews. Coming-soon cabinets keep their existing
  ratings/favorites/comments while gameplay score/unlock gates remain intact.
- Kept official Clerk signature verification while removing full management-client
  construction; pinned and bounded primary-email reads fail closed. Signed-token
  parity and provider-response tests retain session/issuer/authorized-party checks.
- Twenty real local workerd/D1 tests, seven frontend account-transition tests and
  root CI checks pass. CPU samples still exceed Workers Free's budget on some
  account requests; deployed CPU, actual Clerk and browser acceptance are pending.
- Kept the same branch/draft PR. No merge, new app/key/session, access expansion,
  follow-up deployment or production cutover. Exact remaining setup and access
  repairs are recorded in cloudflare-backend/SETUP_AND_ACCEPTANCE.md.

## Social pagination review correction (2026-11-09)

- Addressed the code review's 200-row truncation: favorites/ratings now use full
  database aggregates and server-derived current-player state; comments page
  through complete ordered threads, including replies and newly posted messages.
  Query errors offer Retry rather than presenting a partial thread as complete.
- Real local D1 regressions failed against the previous Worker and pass with the
  correction, covering 451 social records, 425 comments, exact page boundaries,
  own unfavorite/rating changes, cancellation and later-page failures.
- Jeff's conditional approval to merge PR #2 is recorded. Required review and live
  acceptance still block merging: the hosted security allowance is exhausted,
  Clerk/preview access is unresolved and deployed CPU/browser proof is missing.
  No paid credits, credentials, access changes, deployment or production cutover.

## Upload payload accounting security fix (2026-11-09)

- Reproduced the independent review's availability finding: 80 empty 5 MiB
  declarations from seven verified synthetic accounts blocked a legitimate byte
  with 507. Shared quota now charges actual stored chunks, with atomic capacity
  checks and replay-safe byte accounting. Metadata quotas remain unchanged.
- Added a separate additive upgrade for the initialized database. It counts all
  existing completed/partial chunks and retains files, paths and legacy accounting;
  local tests verify rollback, repeat-apply refusal and retained immutable data.
- Apply/verify that upgrade before a matching Worker deployment. This task changes
  source and tests only; no remote migration, deletion, deployment, access, billing
  or usage-reset action was performed.

## Clerk email-code setup and recovery copy (2026-11-09)

- Recorded the parent's confirmed creation of the approved free Clerk Development
  app: required verified email and signup/sign-in codes on; passwords, email links
  and Google off. The existing dashboard-driven Clerk components support this
  without an auth implementation change. Actual delivery/sign-in is unverified.
- Corrected the Cloudflare FAQ's stale Google/account requirement: guest cards
  retain scores/progression without email, with browser-cookie recovery limits;
  optional email-code accounts support return across devices. Public identity
  remains username-based. Legacy backend copy is preserved.
- Documented same-instance preview key destinations, branch-only frontend scope,
  exact issuer/origin requirements and the separate hosted-placement approval.
  This source-only follow-up accessed or placed no keys and created no credential,
  access/security/billing change, migration, deployment, merge or production
  mutation.

## Deterministic guest-limit CI boundary check (2026-11-09)

- Hosted CI on the email-code guidance follow-up exposed a timing assumption:
  an eleven-request guest burst crossed a minute boundary and correctly received
  a fresh allowance, while the test expected the eleventh request to return 429.
- Kept HTTP guest-route limiter wiring coverage and moved exact allowance/reset
  assertions to the actual exported limiter against real local D1 with a controlled
  Node clock. Ten requests pass and the eleventh fails on each side of a
  one-millisecond minute rollover. Production limiter behavior is unchanged.
- Validation: full backend `pnpm check` passes typecheck, build and all 26 real
  local D1/provider-fixture tests. Independent focused review found no blocker.

## Settings username lookup error state (2026-11-09)

- Reproduced the actual Settings component with the actual Cloudflare data adapter
  mounted in an isolated DOM: a synthetic HTTP 503 returned `data: null` plus an
  error, but the UI displayed Available and enabled Save. No real player or
  provider request was used.
- Availability errors, thrown queries and malformed responses now remain
  indeterminate with Retry; only a successful empty lookup means Available.
  Save remains blocked while checking or indeterminate, and stale success/error
  replies cannot replace a newer candidate's verdict. Username edits clear the
  previous verdict immediately. Existing 3–20 eligibility and profile naming
  are unchanged.
- Added seven mounted React component/actual-adapter regressions using the
  dev-only Happy DOM dependency and existing Node test runner. They cover errors,
  retry, taken/available/unchanged and eligibility, stale replies, and saving a
  private player name without renaming the account. Included in `pnpm run ci`.
- Validation: the mounted HTTP-error regression failed before the UI correction
  (Available, Save enabled), then all seven focused cases passed. Case-only input
  retains its checked verdict without a stuck Checking state or redundant query.
- This is source-only work on the existing task branch. No real player settings,
  credentials, provider state, deployment or production changes.

## Controlled Run 'n Gunner CI fixture (2026-11-09)

- The Settings commit's pre-push gate stopped when an unseeded ace run ended at
  60 kills/65,000 points without `wrecking-crew`. The harness, engine and stage
  source were unchanged from its passing baseline; the engine consumes
  `Math.random` for spawns, shots and pickups.
- Compared baseline `2e89636` and Settings candidate `0d66be8` under the same
  predeclared seed 20260824, timestep 1/120 and bot inputs. Source graphs, compiled
  bundles and output hashes matched. Both ace runs won with 64 kills, 65,800
  points and all seven achievements.
- Reset the fixture RNG per synchronous simulation and restore it in `finally`.
  All original gate assertions remain; a same-seed replay additionally compares
  outcomes, score, kills, achievements, stage rows and stats. Gameplay, balance
  and achievement thresholds are unchanged. The original failure and comparison
  receipts are preserved outside the repository.
- Separate pre-existing edge remains: a boss supplying the 60th kill increments
  `kills` without the normal enemy path's achievement check. The seeded 64-kill
  pass does not fix or disprove that edge; no gameplay correction is included.

## Vercel production and preview routing (2026-11-09)

- Following PR #2's merge into `dev` at `1b214da`, added one scoped source-only
  follow-up for the fresh production release. Replaced the automatic static
  config with Vercel's supported named `config` export in `vercel.mjs`, without
  another dependency. Production and preview select distinct reviewed Worker
  origins; same-origin `/api` and `/api/*` precede the unchanged SPA fallback.
- Managed builds force `VITE_ARCADE_BACKEND=cloudflare`. Production requires a
  well-formed `pk_live` whose encoded host is not a Clerk development host;
  non-production accepts only a development key or no key for guests. Checked
  the effective Vite dotenv/process value before compilation and froze that
  value in the bundle. Invalid keys, missing managed-build context, conflicting
  contexts and a config/build target mismatch stop the build without printing key values. A direct Vite
  build cannot skip the same guard.
- Kept the explicit preview JSON for existing deployment workflows, now with
  the same guarded preview build command. Documented the CLI 65.1.0+ override
  requirement and the need to omit `vercel.mjs` when a snapshot substitutes the
  preview JSON as `vercel.json`. Rejected a second automatic static config:
  ordinary Git preview deployments must choose the preview Worker themselves.
- Six focused checks cover real config export/routing, target contradictions,
  production and preview key policies, dotenv fallback/precedence and actual
  app builds under both targets with synthetic keys and a stale backend flag.
  Build outputs use temporary directories, preserving `dist` for existing
  verification tools. Added `pnpm test:vercel` to the protected CI command.
- No credentials, provider settings, data, deployment, merge or PR publication
  are part of this source change. Hosted routing/cookies, real Clerk sign-in,
  production-only resource identity and public gameplay/score readback remain
  the coordinator's release acceptance gates. A preview artifact must not be
  promoted as the production build.

## Cloudflare-only arcade and C++ double feature (2026-12-13)

- Replaced separate landing/home walls with a shared searchable floor, hand-drawn
  flight poster, game and era filters, and direct play. Preserved the launch
  setting, administrative spotlight, existing cabinets, and social features.
- Removed the old database client, auth UI, dependencies and build selector.
  Root `pnpm dev` serves Vite and a local guest-only Worker against disposable
  D1. An exact localhost origin translation is confined to the dev proxy;
  the Worker still requires HTTPS and checks the origin.
- Per Jeff, new games use C++/Wasm and handcrafted artwork, not image
  generation. Canyon Courier is a three-lane delivery flight with a risk/reward
  mail bag. Lantern Grove scrambles a connected tree into a five-board rotation
  puzzle. The host shares controls, sound, achievements and score dispatch.
  Their art totals 98.6 and 140.4 KiB respectively, including cover exports.
- Updated React/DOM, Vite, Router, the Worker tooling and transitive security
  floors. Removed unused dependencies and the Dyad component tagger after a
  browser run caught it corrupting generic JSX. Kept the existing audited
  Clerk backend pin: a newer SDK rejected the positive session parity fixture.
  Do not weaken that test to make an upgrade pass.
- Both frozen installs and `pnpm audit` checks passed with no known advisories.
  Root `pnpm run ci` passed (three Fast Refresh warnings); backend `pnpm check`
  passed all 27 tests. Repeated C++ builds matched byte-for-byte on Windows.
  Deterministic bots exercised 50 routes with wins and losses and solved 500
  boards. Local Chrome played both `/dev` routes at desktop and phone sizes,
  and `/game` guest runs saved 8,100 and 3,500 points respectively. No hosted
  deployment, database write, live Clerk check, or merge.

## Rail-yard 3D cabinets (2026-12-13)

- Added Dead End Depot and Cinder Run as two playable Track A cabinets,
  a 3D floor filter, six D1 achievements and score recaps. No schema change:
  the existing additive `originals.sql` seed includes the new content.
- C++/Wasm owns the rules. Dead End Depot has no final wave. A bounded
  actor pool admits the remaining queue as slots clear, so the waves grow
  without unbounded memory use. Walkers, runners and conductors approach in
  depth. The first shot starts play; upgrade choice stops simulation. Cinder
  Run has 60 rows, three tracks, jump cues and a guaranteed ticket route.
- Shared an instanced WebGL 2 rail yard and hand-drawn SVG textures. The
  art budget includes shared scenery for each game: 93.8 KiB for the shooter,
  80.5 KiB for the cart. All four Wasm outputs rebuilt byte-for-byte.
- The simulation tests cleared 15 waves (630 zombies) at two aspect ratios
  and reached wave 16, plus 50 perfect 1,200 m cart rides and failure cases.
  Chrome exercised `/dev` keyboard and touch controls at desktop and phone
  widths, pulse, upgrades, pause, sound and replay. Local `/game` guest
  runs saved 2,145 and 230 points respectively. Backend checks passed 27/27;
  both dependency audits returned no known vulnerabilities. No live changes.

## Three districts and the Bellkeeper (2026-12-13)

- Dead End Depot adds a Bellkeeper every third wave, an interruptible
  countdown, Ray/Fan switching, three rotating perk upgrades and two
  achievements. The boss replaces a spawn, preserving wave size. Its bell
  resolves independently of the cooldown between ordinary contact hits.
- Cinder Run stops at 400 and 800 m. Choose a one-hit shield or an 18% faster
  Express leg with double ticket points. Ten red seals, clean-leg bonuses
  and two new achievements reward precise runs. A shield hit cannot skip a
  station or the finish. The all-Express maximum stays below the 20,000 cap.
- Both use the same illustrated district previews, choice panel and 3D scenery.
  Added Pine Hollow and Brassworks; moved achievement notices away from play
  controls. Artwork including shared assets: 102.0 KiB depot, 87.7 KiB cart.
- Repeated C++ builds matched byte-for-byte. The six original-game harnesses
  cover two boss interruption methods, a missed bell, special perks, 15 waves,
  both routes across 50 seeds, shield boundaries and replay. Local Chrome
  automated play used live Wasm positions to drive inputs through six waves
  and both cart stops on desktop and phone-sized layouts. An all-Express
  guest run saved 18,680 in local D1. Separate touch-drag, pause, mute and
  replay checks passed. Worker checks passed 27/27; both audits returned no
  known advisories. No hosted changes.

## Rail locker and release preflight (2026-12-13)

- Starting kits use existing medals rather than a second XP system. D1
  stores a selection per card and game, linked to an earned achievement.
  The Worker verifies the originating player, active medal and game before
  equipping. The run snapshots its kit at launch. Practice stays unscored.
- Local and Express lines branch across five districts. Dead End Depot adds
  Switchjack's timed dodge and Stoker's reinforcements. Cinder Run adds a
  starting shield and a +100 bonus per seal (maximum 19,680, cap 20,000).
- Review caught the teaser in the floor count and rotating home title.
  Restored the page headings and playable count. Coming-soon pages remain
  discoverable on the homepage and in search, outside the playable pool.
- Frozen installs, `pnpm run ci` (three Fast Refresh warnings), Worker check
  (28 tests), both audits and identical Wasm rebuilds passed locally. The
  eight originals tests cover the boss counters, missed warnings, mixed
  routes, kit reset and replay. Local Chrome automation used Wasm positions
  to drive inputs, reached both wave-six encounters, completed both cart
  lines and verified earned kits after replay and reload. Checked controls
  in all four `/dev` games, matched 18 game links to headings, and tested
  floor widths from 320 to 1440. No real device or hosted playthrough.
- No remote write. GitHub CLI authentication and the Windows Git credential
  helper blocked publication. The historical CDP driver did not open Chrome
  locally; Playwright checks are not a full verifier receipt. Its Supabase
  guard misses automatic Worker writes. Guest redirects also differ from
  A2. The acceptance key remains unchanged. Verify Vercel's production
  branch, review exact preview trust and follow `README.md` for rollout.

## PR #7 review and verifier write protection (2026-12-14)

- At `9a73de5`, the hosted backend passed. The Linux `check` job stopped
  at the Wasm step before frontend CI. The Linux wheel hash matches PyPI
  and all four Windows rebuilds matched Git. The public annotation only
  reports exit 1, not which command failed. Do not skip the binary diff.
- Changed the verifier's CDP interception to allow known same-origin
  Worker reads while blocking guest creation, play counts and other writes.
  Match guard-induced errors by request ID, not URL: selects and mutations
  use the same endpoints. Schema 2 rejects old unguarded receipts. No
  acceptance key changes or exemptions for startup guest creation.
- A local Chrome fixture received just the two approved reads from twelve
  requests. With the same guard, local Brickstorm rendered without creating
  a guest cookie or increasing its play count. The startup write was logged
  in the load phase and the play count in the play phase. These are guard
  tests, not live/build verifier receipts. The standalone Chrome launcher
  failed to start Crashpad in the Windows sandbox.
- Read-only preflight: Vercel reported Ready but redirected to SSO. Preview
  and production use separate D1s with no new game/medal collisions. No
  Worker or D1 changes, no merges.

## Reproducible Wasm permissions (2026-12-14)

- The log for GitHub job `151724848833` showed that all four links
  succeeded. Only file modes changed from `100644` to `100755`. Set each
  browser asset to `0644` after `wasm-ld` rather than ignoring mode changes
  in Git or weakening the CI diff.
- On Windows, `pnpm build:games` left all four hashes unchanged and the
  Git drift check passed. A clean-output build also confirmed all four
  post-link chmod calls. The Linux runner must confirm POSIX modes.

## Preview rollout and guest verification (2026-12-14)

- GitHub run `49314324662` passed both jobs at `0fdbaa8`, including the
  Linux Wasm rebuild. Vercel reported Ready for that SHA and the matching
  feature alias. Its browser and API routes require Vercel SSO.
- Exported the isolated preview D1 and recorded its restore bookmark before
  applying `rail-loadouts.sql`. Deployed preview Worker version
  `a131a380-4992-4cb1-8dc0-6730a966e431`, preserving the existing bindings
  except for the approved feature origin. Before and after upload the
  module matched SHA-256 `823a1f6ae461b70c19ce22bdb4b6ddd372724c72cad33bea1c4aea75aac0cb8c`.
  The previous preview version was `5961ce93-18f1-4b7a-ba00-3b31025cc668`.
  Applied the reviewed `originals.sql` in one preview batch, adding four
  cabinets and sixteen medals. No production writes.
- A foreign-origin preview request returned 403. The approved-origin
  preview API and local Wasm exercised guest creation, a locked-kit rejection,
  a 1,940-point Cinder Run score, idempotent replay and Bumper retrieval.
  This is not an authenticated Vercel browser receipt.
- Prepared the answer key independently on `feature/guest-verification-key`.
  Schema 3 records the blocked empty guest request separately only if the
  pinned key opts in. Both verifier servers now use disposable local D1
  databases. A10 recognizes pnpm 12's exact command lines; removing the
  build command still fails the check.
- Local Chrome smoke with the proposed key checked seven headings, five
  destinations, 18 game links and both 3D practice scenes, with 33 blocked
  startup requests and no unexpected writes. Live smoke found pre-existing
  A1/A5 differences and a blocked Clerk probe. No full verifier pass claimed.

## Independent review corrections (2026-12-14)

- Both independent reviewers approved the key-only #8 at `79de9c2` and
  requested changes on #7 at `315d9ca`. The key stays on its own branch.
- Pay the first counter per guardian only; a ten-minute Wasm regression
  keeps a lone Switchjack at full health and scores no extra points.
  Clamp a fatal cart collision at its row, including a loss at 1,200 m.
  Rebuilt both shipped modules with Zig 0.14.1.
- Wait for the initial card before mounting scored games; practice stays
  independent. Consume the one-shot play intent and count only a mounted
  run, not the locker. Keep search keystrokes out of cabinet shortcuts.
  Chrome checked both rail games in practice and scored modes at 390 and
  1440 px, Brickstorm search running and paused, locker abandonment,
  Back/Forward and refresh. With guest creation delayed, a first Lantern
  Grove solve saved both medals to the resolved guest.
- Guest interception stays fail-first. Pair paused POSTs and Network
  events in either CDP order, requiring the current navigation, main
  frame, browser Origin and initial session exchange. A proposed-key
  Chrome stress check blocked 106 guest attempts and saw no unexpected
  writes. A10 checks explicit operations, not the candidate manifest.
  Removing or aliasing any required step failed the local control.
- D1 rejects mismatched game and achievement identities in the atomic
  seed batch. All 29 backend tests passed, including collision rollback.
  Both audits were clean. Worker bytes unchanged. No hosted writes.
- These are Playwright/CDP checks, not a release receipt: standalone
  Chrome failed to initialize Crashpad in the Windows sandbox. A guarded
  production sample still saw A1 and A5 differences and no arcade cookie.
  Vercel preview still redirected to SSO.

## Ten levels or endless (2026-12-14)

- Jeff pushed `ff6a74b`. GitHub run `49441071267` passed and the two
  independent re-reviews approved that revision. The following changes
  are newer and need their own hosted checks.
- Left Dead End Depot endless. Extended Cinder Run to ten 400 m levels,
  with nine forks and a different jump cadence and speed curve per leg.
  Canyon Courier now pauses for ten flight briefings with quotas, denser
  storms, and one heart restored between flights. Lantern Grove expands
  to 5×5 for the second set of five boards. Turn budgets are based on
  the generated solution with a nonnegative allowance on every board.
- Retained the existing game and medal IDs. Updated finish requirements
  and raised the two stock score caps to 70,000. Tested reseeding, custom
  limits, saved scores, publication settings and rejection above the cap
  against disposable D1. All 30 backend tests and both audits passed.
- Zig 0.14.1 reproduced all four Wasm modules. Exercised all 512 cart
  route combinations at 24 FPS and solved 10,000 visible puzzle boards.
  Chrome tested keyboard/touch, pause, replay and mobile/desktop layouts.
  Automated play on local D1 recorded one final score per completed game:
  Canyon Courier 66,450 and Cinder Run 65,960 with accelerated frame times,
  Lantern Grove 7,000 with DOM tile input. No hosted data changed.

## Dead Air joins the floor (2026-12-15)

- Jeff asked for DEAD AIR · Sign-Off as an extra game with a card that fits
  the others, then approved releasing it with the redesign and the four
  new games. Dead End Depot stays endless.
- Shipped the game's portable build as a Track B cabinet. It posts
  `ARCADE_READY`, three medals and one score to an exact parent origin.
  The score waits for the player to press POST SCORE, because the results
  panel would otherwise cover the sign-off card.
- Catalog games may now capture the mouse (`allow-pointer-lock`); uploaded
  games keep the old sandbox. The frame takes keyboard focus when it
  reports ready. Nothing else in the sandbox changed.
- `originals.sql` now carries `score_label` and `html_path`. Its slug check
  compares the row's own track, so a Track B row survives a reseed and a
  Track A squatter still aborts the batch. Covered by the catalog test.
- Discarded a first cover made with image generation: it broke the
  handcrafted-art rule. Redrew it as flat SVG with a 640 px PNG export.
- Played the full route inside the game page at 1280x900 and 390x844: guest
  card, mouse capture, pause, sign-off, $653 saved, three medals, replay. A
  touch-emulated pass checked menus, the stick and pause. The other four
  also passed full runs at both sizes: Canyon Courier 66,450, Cinder Run
  65,960, Lantern Grove 7,000, Dead End Depot 37,170 at wave 8.
- All of this ran in Chrome against disposable local D1. No physical phone
  was used.

## Five games and the redesign go live (2026-12-15)

- Merged #7 and #9 into `dev`, then released with #10 (`3a5a4d2`). #8 had
  already landed. CI passed on each, with no automated review findings.
- Confirmed the production branch from Vercel's own record: the live
  deployment `G935rFx` was the Git build of `prod`'s last merge, with the live
  Clerk key. Project settings were not readable from this host.
- Baseline at 2026-12-15T04:28:38Z: 15 games, 110 medals, 76 cards, 1 score,
  no clashes. The backup is D1 Time Travel at that minute; no full SQL
  export was made, because this host's token lacks D1 export access.
- Rehearsed `originals.sql` on preview D1, then on production: added
  `rail_loadouts`, uploaded Worker `f5d12280` inactive, compared all five
  bindings and the runtime with `45578517`, switched, checked the old site,
  merged #10, checked the new bundle and files, and applied the seed as one
  batch. 20 games and 129 medals; existing cards, scores and awards unchanged.
- Played live as one fresh guest: all five start. Cinder Run saved 6,775 and
  its Bumper kit survived a reload. Dead Air saved $653 and three medals. Those
  two scores are still on the boards.
- The verifier's live half passes every invariant row with 19 cabinets. So did
  its build half. They ran separately, not as one combined `run-all.sh`
  receipt. Chromium needed `--no-sandbox` on this Ubuntu host.
