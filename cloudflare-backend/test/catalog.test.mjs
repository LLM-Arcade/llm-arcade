import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile, access } from "node:fs/promises";
import { build } from "esbuild";
import { fixture, ORIGIN, cookies } from "./fixture.mjs";
import { schemaStatements } from "../scripts/schema-statements.mjs";

test("rail kits require the correct card's medal and survive signup, replay and reseeding", async () => {
  const app = await fixture({ catalog: true });
  try {
    const statements = await schemaStatements(["rail-loadouts.sql", "originals.sql"]);
    const seed = () => app.db.batch(statements.map(({ sql }) => app.db.prepare(sql)));
    await seed();
    const guest = cookies(await app.post("/api/auth/guest", {}));
    const me = (await (await app.request("/api/me", { headers: { Cookie: guest } })).json()).data;
    const depot = "original:dead-end-depot", cart = "original:cinder-run";
    const rpc = (auth, playerId, gameId, name, args = {}) => app.post("/api/community/rpc", {
      name, args: { p_expected_player_id: playerId, p_game_id: gameId, ...args },
    }, auth);
    const read = async (auth, game, owner = me.id) => {
      const response = await rpc(auth, owner, game, "get_rail_loadout");
      assert.equal(response.status, 200);
      return (await response.json()).data;
    };
    const set = (game, kit, auth = guest, owner = me.id) =>
      rpc(auth, owner, game, "set_rail_loadout", { p_kit: kit });
    assert.equal((await set(cart, 1, "")).status, 401);
    assert.equal((await set(depot, 1)).status, 403);
    assert.equal((await set(cart, "1")).status, 400);
    assert.equal((await set("original:lantern-grove", 0)).status, 400);
    assert.equal((await set(cart, 0, { Cookie: guest, Origin: "https://other.example.test" })).status, 403);
    for (const [game, first, second] of [[depot, "night-shift", "bell-breaker"], [cart, "fare-paid", "stamp-book"]]) {
      assert.deepEqual(await read(guest, game), { available: [0], equipped: 0 });
      for (const [kit, slug] of [[1, first], [2, second]]) {
        assert.equal((await set(game, kit)).status, 403);
        assert.equal((await rpc(guest, me.id, game, "unlock_achievement", { p_slug: slug })).status, 200);
        assert.equal((await set(game, kit)).status, 200);
        assert.equal((await read(guest, game)).equipped, kit);
      }
    }
    await seed();
    const linked = await app.login({}, guest);
    assert.equal(linked.user.id, me.id);
    assert.deepEqual(await read(linked.auth, cart), { available: [0, 1, 2], equipped: 2 });
    const other = await app.login({ sub: "user_bob", email: "bob@example.test" });
    assert.equal((await set(cart, 0, other.auth)).status, 409);
    assert.equal((await rpc(other.auth, me.id, cart, "get_rail_loadout")).status, 409);
    assert.equal((await set(cart, 2, other.auth, other.user.id)).status, 403);
    assert.deepEqual(await read(other.auth, cart, other.user.id), { available: [0], equipped: 0 });
    assert.equal((await set(cart, 0, linked.auth)).status, 200);
    assert.deepEqual(await read(linked.auth, cart), { available: [0, 1, 2], equipped: 0 });
    assert.equal((await read(linked.auth, depot)).equipped, 2);
  } finally { await app.runtime.dispose(); }
});

test("originals add playable cabinets and valid achievement slugs without replacing the catalog", async () => {
  const app = await fixture({ catalog: true, accounts: false });
  try {
    const statements = await schemaStatements(["originals.sql"]);
    const seed = () => app.db.batch(statements.map(({ sql }) => app.db.prepare(sql)));
    await seed();
    await app.post("/api/games/original%3Acanyon-courier/play", {});
    await seed();
    for (const [slug, medals] of [
      ["canyon-courier", ["first-post", "full-bag", "sunset"]],
      ["lantern-grove", ["first-light", "light-touch", "dawn"]],
      ["dead-end-depot", ["night-shift", "century", "last-train", "bell-breaker", "twenty-deep"]],
      ["cinder-run", ["fare-paid", "air-time", "terminus", "stamp-book", "no-brakes"]],
      ["dead-air", ["first-sign-off", "clean-signal", "prime-time"]],
    ]) {
      const { data: game } = await (await app.request(`/api/games/${slug}`)).json();
      assert.equal(game.status, "published");
      assert.equal(game.play_count, slug === "canyon-courier" ? 1 : 0);
      await access("../public" + game.art_url);
      if (game.track === "B") {
        const html = await readFile("../public" + game.html_path, "utf8");
        for (const medal of medals) assert.ok(html.includes(medal), `${slug} never unlocks ${medal}`);
      } else assert.equal(game.html_path, null);
      const response = await app.post("/api/community/rpc", { name: "get_game_achievements", args: { p_game_id: game.id } });
      assert.deepEqual((await response.json()).data.map(row => row.slug), medals);
    }
    assert.equal((await app.db.prepare("SELECT count(*) AS n FROM games").first()).n, 20);
  } finally { await app.runtime.dispose(); }
});

test("ten-level catalog upgrades preserve old runs and accept the new finishing scores", async () => {
  const app = await fixture({ catalog: true, accounts: false });
  try {
    const statements = await schemaStatements(["originals.sql"]);
    const seed = () => app.db.batch(statements.map(({ sql }) => app.db.prepare(sql)));
    await seed();
    const guest = cookies(await app.post("/api/auth/guest", {}));
    const me = (await (await app.request("/api/me", { headers: { Cookie: guest } })).json()).data;
    const games = [["cinder-run", 20000, 69360], ["canyon-courier", 30000, 66450], ["lantern-grove", 10000, 7000]];
    for (const [slug, cap] of games) {
      await app.db.prepare("UPDATE games SET score_cap = ?, description = 'Old route' WHERE slug = ?").bind(cap, slug).run();
    }
    await app.db.prepare("UPDATE achievements SET description = 'Old goal' WHERE id = 'grove-clear'").run();
    await seed();
    for (const [slug, , score] of games) {
      const { data: game } = await (await app.request(`/api/games/${slug}`)).json();
      assert.match(game.description, /\b10\b/);
      assert.equal(game.score_cap, slug === "lantern-grove" ? 10000 : 70000);
      const save = value => app.post("/api/scores", {
        game_id: game.id, expected_player_id: me.id, run_id: crypto.randomUUID(), score: value,
      }, guest);
      assert.equal((await save(game.score_cap + 1)).status, 400);
      assert.equal((await save(score)).status, 201);
    }
    await app.db.prepare("UPDATE games SET score_cap = 80000, status = 'archived' WHERE slug = 'cinder-run'").run();
    await seed();
    const cart = await app.db.prepare("SELECT score_cap, status FROM games WHERE slug = 'cinder-run'").first();
    assert.deepEqual(cart, { score_cap: 80000, status: "archived" });
    assert.match((await app.db.prepare("SELECT description FROM achievements WHERE id = 'grove-clear'").first()).description, /10 groves/);
    assert.equal((await app.db.prepare("SELECT count(*) AS n FROM scores WHERE user_id = ?").bind(me.id).first()).n, 3);
  } finally { await app.runtime.dispose(); }
});

test("originals reject conflicting game and medal identities and roll back the entire batch", async () => {
  const app = await fixture({ catalog: true, accounts: false });
  try {
    const statements = await schemaStatements(["originals.sql"]);
    const seed = () => app.db.batch(statements.map(({ sql }) => app.db.prepare(sql)));
    const count = async () => (await app.db.prepare("SELECT count(*) AS n FROM games WHERE id LIKE 'original:%'").first()).n;
    const insertGame = app.db.prepare(`INSERT INTO games (id, slug, title, era, track, status, score_cap, created_at, data_origin)
      VALUES (?, ?, 'Other', 'Original', ?, 'archived', 99, '2026-12-14', 'new')`);
    for (const [id, slug, track] of [
      ["original:lantern-grove", "unrelated", "A"], ["original:cinder-run", "cinder-run", "B"],
      ["another-id", "dead-end-depot", "A"], ["original:dead-air", "dead-air", "A"],
    ]) {
      await insertGame.bind(id, slug, track).run();
      await assert.rejects(seed, /constraint failed/i);
      assert.equal(await count(), Number(id.startsWith("original:")));
      await app.db.prepare("DELETE FROM games WHERE id = ?").bind(id).run();
    }
    await app.db.prepare(`INSERT INTO achievements (id, game_id, slug, name, xp)
      SELECT 'grove-clear', id, 'dawn', 'Other', 10 FROM games LIMIT 1`).run();
    await assert.rejects(seed, /constraint failed/i);
    assert.equal(await count(), 0);
    assert.equal(await app.db.prepare("SELECT id FROM achievements WHERE id = 'depot-first'").first(), null);
    await app.db.prepare("DELETE FROM achievements WHERE id = 'grove-clear'").run();
    await seed();
    await app.db.prepare("UPDATE achievements SET slug = 'other' WHERE id = 'grove-clear'").run();
    await app.db.prepare("UPDATE games SET description = 'preserve me' WHERE id = 'original:cinder-run'").run();
    await assert.rejects(seed, /constraint failed/i);
    assert.equal((await app.db.prepare("SELECT description FROM games WHERE id = 'original:cinder-run'").first()).description, "preserve me");
  } finally { await app.runtime.dispose(); }
});

test("reconstructed catalog uses shipped assets and the frontend API client saves/readbacks real D1 scores", async () => {
  const app = await fixture();
  try {
    const metadata = JSON.parse(await readFile("catalog/reconstructed.json", "utf8"));
    const sql = (await readFile("schema/catalog.sql", "utf8")).replace(/^--.*$/gm, "");
    // Strings can contain semicolons; use the generated one-INSERT-per-line format.
    await app.db.batch(sql.split("\n").filter(line => line.startsWith("INSERT ")).map(line => app.db.prepare(line)));
    assert.equal((await app.db.prepare('SELECT count(*) AS n FROM "user"').first()).n, 0);
    const rows = (await (await app.request("/api/games")).json()).data;
    assert.equal(rows.length, 15);
    assert.equal(rows.filter(row => row.status === "published").length, 14);
    assert.ok(rows.every(row => row.data_origin === "reconstructed"));
    assert.equal(metadata.historical_data_recovered, false);
    assert.equal(rows.filter(row => row.track === "B").length, 4);
    for (const game of rows) {
      await access("../public" + game.art_url);
      if (game.track === "B") await access("../public" + game.html_path);
    }
    assert.equal((await app.request("/api/games/rune-ruin")).status, 200);
    assert.equal((await app.request("/api/games/does-not-exist")).status, 404);
    const player = await app.login();
    const compiled = await build({ entryPoints: ["../src/lib/arcade-api.ts"], bundle: true, format: "iife", globalName: "ArcadeClient", write: false });
    // Evaluate the actual client module against an injected local transport.
    // No global fetch patch, browser claims, production calls or live accounts.
    const client = new Function("fetch", compiled.outputFiles[0].text + ";return ArcadeClient;")(async (url, options) => {
      assert.equal(options.credentials, "same-origin");
      return app.request(url, { ...options, headers: { ...options.headers, ...player.auth } });
    });
    await client.arcadePost("/scores", { game_id: "reconstructed:munch-maze", run_id: crypto.randomUUID(), score: 123 });
    assert.equal((await client.arcadeData("/games/munch-maze/personal-best")).score, 123);
    assert.equal((await client.arcadeData("/games/munch-maze/leaderboard?period=all"))[0].user_id, player.user.id);
    await client.arcadePost("/profile", { username: "fresh_player", name: "Fresh Player" });
    const card = await client.arcadeData("/players/fresh_player");
    assert.equal(card.top_scores[0].best_score, 123);
    assert.equal("email" in card.profile, false);
    assert.equal("google_sub" in card.profile, false);
    await assert.rejects(client.arcadePost("/profile", { username: "hacker", name: "Hacker", role: "admin" }), error => error.status === 400);
    assert.equal((await app.post("/api/auth/guest", { username: "route_limit_guest" })).status, 200);
    assert.equal((await app.db.prepare("SELECT SUM(count) AS n FROM auth_rate_limits").first()).n, 1,
      "Guest creation must pass through the real request limiter");
  } finally { await app.runtime.dispose(); }
});

test("guest rate limits allow ten requests per minute and reset at the boundary", async t => {
  const app = await fixture({ accounts: false });
  try {
    // Node's clock controls the actual exported limiter, while its statements
    // still execute against real local D1. A wall-clock HTTP burst may legally
    // cross a minute boundary and receive more than ten successful responses.
    const compiled = await build({ entryPoints: ["src/auth.ts"], bundle: true, platform: "node", format: "esm", write: false });
    const { rateLimit } = await import("data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].text).toString("base64"));
    const now = Date.parse("2026-11-09T16:00:59.999Z");
    t.mock.timers.enable({ apis: ["Date"], now });
    const request = new Request(ORIGIN + "/api/auth/guest", { headers: { "CF-Connecting-IP": "192.0.2.10" } });
    const env = { APP_ORIGIN: ORIGIN, ARCADE_DB: app.db };
    for (let i = 0; i < 10; i++) await rateLimit(request, env, "/guest");
    await assert.rejects(() => rateLimit(request, env, "/guest"), error => error.status === 429);
    t.mock.timers.setTime(now + 1);
    for (let i = 0; i < 10; i++) await rateLimit(request, env, "/guest");
    await assert.rejects(() => rateLimit(request, env, "/guest"), error => error.status === 429);
    const buckets = (await app.db.prepare("SELECT identity,bucket,count FROM auth_rate_limits ORDER BY bucket").all()).results;
    assert.deepEqual(buckets.map(({ bucket, count }) => [bucket, count]), [
      [Math.floor(now / 60000), 11], [Math.floor(now / 60000) + 1, 11],
    ]);
    assert.equal(buckets[0].identity, buckets[1].identity, "Only the minute bucket resets; the same day's IP identity remains stable");
  } finally {
    t.mock.timers.reset();
    await app.runtime.dispose();
  }
});
