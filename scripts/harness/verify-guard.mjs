import assert from "node:assert/strict";
import { test } from "node:test";
import { guardRequests } from "../../.claude/skills/verify/scripts/cdp.mjs";
import { classifyBlocked } from "../../.claude/skills/verify/scripts/receipt.mjs";

const origin = "https://arcade.example.test";

test("the verifier installs interception before navigation and only forwards known reads", async () => {
  const calls = [], blocked = [];
  let pause;
  await guardRequests({
    on(event, callback) { if (event === "Fetch.requestPaused") pause = callback; },
    async send(method, options) { calls.push([method, options]); },
  }, new Set([origin]), entry => blocked.push(entry));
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
    pause({ requestId, networkId, request: { method, url, postData, headers: { "Content-Type": "application/json", Origin: origin } } });
    assert.deepEqual(calls.splice(0), [allow
      ? ["Fetch.continueRequest", { requestId }]
      : ["Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }]], `${method} ${url}`);
    assert.deepEqual(blocked.splice(0), allow ? [] : [{ text: `${method} ${url.split("?")[0]}`, networkId, guestStartup: false }]);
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
  check(false, "/api/auth/guest", {});
  check(false, "/api/auth/guest", {}, "PUT");
  check(false, "/api/auth/guest?other=1", {});
  check(false, "https://other.example.test/api/auth/guest", {});
  check(false, "/api/auth/account", {});
  check(true, "https://fixture.supabase.co/rest/v1/rpc/get_board", {});
  check(false, "https://fixture.supabase.co/rest/v1/rpc/increment_play_count", {});
});

test("only the main document's first guest POST immediately after its session check qualifies", async () => {
  const events = {}, calls = [];
  await guardRequests({
    on(event, callback) { events[event] = callback; },
    async send(method) { calls.push(method); },
  }, new Set([origin]), entry => calls.push(entry));
  calls.length = 0;
  const frame = { id: "main", loaderId: "nav", securityOrigin: origin, url: `${origin}/games` };
  const context = { frameId: frame.id, loaderId: frame.loaderId, documentURL: frame.url, type: "Fetch" };
  const session = { ...context, requestId: "session", request: { method: "GET", url: `${origin}/api/auth/get-session` } };
  const response = { ...context, requestId: "session", timestamp: 10, response: { url: session.request.url, status: 200 } };
  const request = { method: "POST", url: `${origin}/api/auth/guest`, postData: "{}",
    headers: { origin, "Content-Type": "application/json" } };
  function begin() {
    events["Page.frameNavigated"]({ frame });
    events["Network.requestWillBeSent"](session);
    events["Network.responseReceived"](response);
  }
  const sent = changes => events["Network.requestWillBeSent"]({ ...context, requestId: "guest", timestamp: 10.02, request, ...changes });
  const pause = changes => events["Fetch.requestPaused"]({ requestId: "intercepted", networkId: "guest", frameId: frame.id, request, ...changes });
  function attempt(expected, network, paused) {
    sent(network);
    pause(paused);
    assert.equal(calls.length, 2);
    assert.equal(calls[0], "Fetch.failRequest");
    assert.equal(calls[1].guestStartup, expected);
    calls.length = 0;
  }
  begin();
  pause();
  assert.equal(calls[0], "Fetch.failRequest");
  assert.equal(calls[1].guestStartup, false);
  sent();
  assert.equal(calls[1].guestStartup, true);
  calls.length = 0;
  begin();
  attempt(true);
  attempt(false); // no repeat on the same navigation
  for (const headers of [{}, { origin: "null" }, { origin: "https://other.example.test" },
    { Origin: "null" }, { "Content-Type": "text/plain" }]) {
    begin();
    const values = { ...request.headers, ...headers };
    if (!Object.keys(headers).length) delete values.origin;
    attempt(false, {}, { request: { ...request, headers: values } });
  }
  for (const changes of [{ frameId: "child" }, { loaderId: "stale" }, { documentURL: "about:blank" },
    { timestamp: 12 }, { timestamp: 9 }, { redirectResponse: {} }]) {
    begin();
    attempt(false, changes);
  }
  for (const changes of [{ networkId: undefined }, { frameId: "child" }, { request: { ...request, postData: '{"x":1}' } }]) {
    begin();
    attempt(false, {}, changes);
  }
  begin();
  events["Page.frameNavigated"]({ frame: { ...frame, loaderId: "next" } });
  attempt(false);
  events["Page.frameNavigated"]({ frame });
  events["Network.requestWillBeSent"](session);
  events["Network.responseReceived"]({ ...response, response: { ...response.response, status: 403 } });
  attempt(false);
});

test("guest startup stays blocked and is reported separately only under the approved key", () => {
  const guest = { phase: "load", guestStartup: true, text: `POST ${origin}/api/auth/guest` };
  const other = { phase: "load", guestStartup: false, text: `POST ${origin}/api/scores` };
  assert.deepEqual(classifyBlocked([guest], {}).unexpectedWrites, [guest.text]);
  assert.deepEqual(classifyBlocked([guest, other, { ...guest, phase: "play" }], { blockedGuestStartup: true }), {
    blockedGuestStartup: ["POST /api/auth/guest"], unexpectedWrites: [other.text], blockedDuringD11: [guest.text],
  });
});
