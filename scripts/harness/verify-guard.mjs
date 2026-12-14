import assert from "node:assert/strict";
import { test } from "node:test";
import { guardRequests } from "../../.claude/skills/verify/scripts/cdp.mjs";

const origin = "https://arcade.example.test";

test("the verifier installs interception before navigation and only forwards known reads", async () => {
  const calls = [], blocked = [];
  let pause;
  await guardRequests({
    on(event, callback) {
      assert.equal(event, "Fetch.requestPaused");
      pause = callback;
    },
    async send(method, options) { calls.push([method, options]); },
  }, new Set([origin]), (...entry) => blocked.push(entry));
  assert.deepEqual(calls.splice(0), [
    ["Network.setBypassServiceWorker", { bypass: true }],
    ["Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] }],
  ]);

  let id = 0;
  function check(allow, path, body, method = "POST") {
    const url = new URL(path, origin).href;
    const requestId = String(++id);
    const postData = typeof body === "string" ? body : JSON.stringify(body);
    const networkId = `network.${id}`;
    pause({ requestId, networkId, request: { method, url, postData } });
    assert.deepEqual(calls.splice(0), [allow
      ? ["Fetch.continueRequest", { requestId }]
      : ["Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }]], `${method} ${url}`);
    assert.deepEqual(blocked.splice(0), allow ? [] : [[method, url, networkId]]);
  }

  for (const method of ["GET", "HEAD", "OPTIONS"]) check(true, "/api/games", undefined, method);
  check(true, "/api/community/query", { operation: "select", table: "profiles" });
  for (const name of ["get_game_social_summary", "get_game_achievements", "get_user_top_scores", "get_rail_loadout"]) {
    check(true, "/api/community/rpc", { name });
  }
  for (const path of ["auth/guest", "auth/account", "auth/sign-out", "games/g/play", "scores", "profile", "storage/files"]) {
    check(false, `/api/${path}`, { operation: "select" });
  }
  for (const operation of ["insert", "delete", "update", "upsert"]) check(false, "/api/community/query", { operation });
  for (const name of ["set_rail_loadout", "unlock_achievement", "admin_set_role", "get_unknown"]) {
    check(false, "/api/community/rpc", { name });
  }
  for (const body of [undefined, "{", "null", [], { name: "get_game_achievements" }]) check(false, "/api/community/query", body);
  check(false, "/api/community/query", { operation: "select" }, "PUT");
  check(false, "https://other.example.test/api/community/query", { operation: "select" });
  check(true, "https://fixture.supabase.co/rest/v1/rpc/get_board", {});
  check(false, "https://fixture.supabase.co/rest/v1/rpc/increment_play_count", {});
});
