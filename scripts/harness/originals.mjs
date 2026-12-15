import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function load(slug) {
  const file = new URL(`../../src/games/${slug}/engine.wasm`, import.meta.url);
  return new WebAssembly.Instance(new WebAssembly.Module(readFileSync(file))).exports;
}

function aimNearest(g, aspect, range = Infinity) {
  let nearest = range;
  for (let i = 0; i < g.count(); ++i) {
    if (g.kind(i) <= 0 || g.depth(i) >= nearest) continue;
    nearest = g.depth(i);
    const span = g.viewHeight() * nearest;
    g.aim(.5 + (g.x(i) - g.position()) / (span * aspect),
      g.horizon() + (g.eye() - 1.83 * g.scale(i)) / span);
  }
  return nearest < range;
}

test("depot: unlimited waves, charged pulse, upgrade gate, all medals and a terminal loss", () => {
  const g = load("dead-end-depot");
  for (const aspect of [.85, 1.92]) {
    g.init(17);
    g.viewport(aspect);
    g.tick(.1, 0, 0, 0);
    assert.equal(g.time(), 0, "no damage until the first shot");
    g.trigger(1);
    const kinds = new Set();
    let bursts = 0;
    for (let frame = 0; frame < 20000 && g.wave() < 16 && !g.result(); ++frame) {
      if (g.shop()) {
        const wave = g.wave();
        const time = g.time();
        g.tick(.1, 1, 0, 0);
        assert.equal(g.time(), time);
        g.upgrade(0);
        assert.equal(g.shop(), 1);
        g.upgrade(g.strength() < 5 ? 1 : g.speed() < 6 ? 2 : 3);
        assert.equal(g.atJunction(), Number(wave % 3 === 0));
        if (g.atJunction()) {
          g.route(0);
          g.upgrade(3);
          g.tick(.1, 1, 0, 0);
          assert.equal(g.time(), time);
          assert.equal(g.wave(), wave);
          g.route(1);
        }
        assert.equal(g.wave(), wave + 1);
        assert.equal(g.left(), 10 + 4 * g.wave());
        assert.equal(g.district(), Math.floor(wave / 3) % 3);
        assert.equal(g.bossHp() > 0, g.wave() % 3 === 0);
        g.trigger(1);
        continue; // Observe the new wave before firing or spending the next pulse.
      }
      for (let i = 0; i < g.count(); ++i) {
        if (g.kind(i) > 0) kinds.add(g.kind(i));
      }
      aimNearest(g, aspect);
      if (g.energy() === g.required() && g.left() > 0) {
        g.burst();
        assert.equal(g.energy(), 0);
        assert.ok(g.pulse() > 0);
        bursts++;
      }
      g.tick(1 / 60, 0, 0, 0);
    }
    assert.ok(bursts > 0);
    assert.equal(g.wave(), 16);
    assert.equal(g.down(), 630);
    assert.equal(g.defeated(), 5);
    assert.equal(g.medals(), 31);
    assert.deepEqual([...kinds].sort(), [1, 2, 3, 4, 5, 6]);
    assert.equal(g.result(), 0, "no victory screen after wave 15");
    assert.ok(g.score() > 0 && g.score() <= 99999999);
  }
  g.init(3);
  g.trigger(1);
  g.trigger(0);
  for (let i = 0; i < 600; ++i) g.tick(1 / 30, 0, 0, 0);
  assert.equal(g.result(), -1);
  assert.equal(g.hp(), 0);
  assert.equal(g.down(), 1);
  const final = g.score();
  g.burst();
  g.upgrade(3);
  g.tick(.1, 0, 0, 0);
  assert.equal(g.score(), final);
  assert.equal(g.medals(), 0);
});

test("depot: fan, special ranks, bell interruptions and replay reset", () => {
  const g = load("dead-end-depot");
  function clearWave() {
    g.trigger(1);
    for (let i = 0; i < 1800 && !g.shop(); ++i) {
      aimNearest(g, 1.9);
      g.tick(1 / 60, 0, 0, 0);
    }
    assert.equal(g.shop(), 1);
    assert.equal(g.energy(), g.required());
  }
  for (const method of ["pulse", "ray", "miss"]) {
    g.init(17);
    g.viewport(1.9);
    assert.equal(g.wide(), 0);
    assert.equal(g.required(), 8);
    assert.equal(g.defeated(), 0);
    assert.equal(g.interrupts(), 0);
    g.swap();
    clearWave();
    assert.equal(g.swept(), 14);
    assert.equal(g.special(), 4);
    g.upgrade(4);
    assert.equal(g.rank(4), 1);
    g.swap();
    clearWave();
    assert.equal(g.special(), 5);
    g.upgrade(4);
    assert.equal(g.rank(5), 1);
    assert.equal(g.kind(0), 4);
    for (let i = 0; i < 80; ++i) g.tick(1 / 60, 0, 0, 0);
    assert.ok(g.warning() > 0);
    if (method === "miss") {
      while (g.warning() > .02) g.tick(1 / 60, 0, 0, 0);
      const hp = g.hp();
      g.tick(.03, 0, 0, 0);
      assert.equal(g.hp(), hp - 22, "contact immunity cannot cancel a missed bell");
      assert.equal(g.warning(), 0);
      assert.equal(g.interrupts(), 0);
      continue;
    }
    if (method === "pulse") {
      g.burst();
      assert.equal(g.energy(), 0);
      assert.ok(g.freeze() > 0);
      const time = g.time();
      g.tick(.1, 0, 0, 0);
      assert.equal(g.time(), time);
    } else {
      g.aim(.5, .25);
      g.trigger(1);
      for (let i = 0; i < 32; ++i) g.tick(1 / 60, 0, 0, 0);
      assert.equal(g.hitsNeeded(), 0);
    }
    assert.equal(g.warning(), 0);
    assert.equal(g.interrupts(), 1);
    assert.ok(g.silence() > 0);
    clearWave();
    assert.equal(g.defeated(), 1);
    assert.equal(g.special(), 6);
    g.upgrade(4);
    assert.equal(g.required(), 7);
    assert.equal(g.energy(), 7);
  }
});

test("depot: kits reset, forks change guardians and missed warnings have distinct costs", () => {
  const g = load("dead-end-depot");
  for (const route of [1, 2]) {
    for (const counter of [true, false]) {
      g.init(29, route);
      assert.equal(g.rank(5), Number(route === 1));
      assert.equal(g.rank(4), Number(route === 2));
      g.viewport(1.9);
      g.route(route);
      assert.equal(g.district(), 0);
      for (let wave = 1; wave <= 5; ++wave) {
        g.trigger(1);
        for (let i = 0; i < 2400 && !g.shop(); ++i) {
          aimNearest(g, 1.9);
          g.tick(1 / 60, 0, 0, 0);
        }
        assert.equal(g.shop(), 1);
        g.upgrade(1);
        if (wave === 3) {
          assert.equal(g.nextDistrict(route), route === 1 ? 1 : 3);
          g.route(route);
          assert.equal(g.district(), route === 1 ? 1 : 3);
        }
      }
      assert.equal(g.wave(), 6);
      assert.equal(g.kind(0), route === 1 ? 5 : 6);
      for (let frame = 0; frame < 90; frame++) g.tick(1 / 60, 0, 0, 0);
      assert.ok(g.warning() > 0);
      const left = g.left(), stops = g.interrupts();
      if (counter && route === 1) {
        assert.equal(g.dodgeDirection(), -1);
        g.dodge();
        assert.equal(g.dodgeDirection(), 0);
      } else if (counter) {
        g.swap();
        g.aim(.5, .25);
        g.trigger(1);
        g.trigger(0);
      }
      // Ordinary runners may also land hits during the countdown. Isolate
      // the warning's own damage on the frame it resolves.
      for (let frame = 0; frame < 180 && g.warning() > .02; frame++) g.tick(1 / 60, 0, 0, 0);
      const health = g.hp();
      if (g.warning()) g.tick(.03, 0, 0, 0);
      assert.equal(g.interrupts(), stops + Number(counter));
      assert.equal(g.firstCounter(), Number(counter));
      assert.equal(g.left(), left + (!counter && route === 2 ? 4 : 0));
      assert.equal(g.hp(), health - (!counter && route === 1 ? 30 : 0));
    }
  }
  g.init(29);
  assert.equal(g.rank(5) + g.rank(4), 0);
  assert.equal(g.district(), 0);
});

test("depot: dodging a lone Switchjack still protects the player but cannot farm points", () => {
  const g = load("dead-end-depot");
  g.init(29);
  g.viewport(1.9);
  for (let wave = 1; wave <= 5; wave++) {
    g.trigger(1);
    for (let i = 0; i < 2400 && !g.shop(); i++) {
      aimNearest(g, 1.9);
      g.tick(1 / 60, 0, 0, 0);
    }
    assert.equal(g.shop(), 1);
    g.upgrade(1);
    if (wave === 3) g.route(1);
  }
  assert.equal(g.kind(0), 5);
  // Let the ordinary enemies approach. The guardian stays at least 6.5 away.
  for (let i = 0; i < 2400 && g.left() > 1; i++) {
    g.dodge();
    g.trigger(Number(aimNearest(g, 1.9, 5)));
    g.tick(1 / 60, 0, 0, 0);
  }
  g.trigger(0);
  assert.equal(g.left(), 1);
  assert.equal(g.bossHp(), g.bossHealthMax());
  const score = g.score(), hp = g.hp(), stops = g.interrupts();
  for (let i = 0; i < 6000; i++) {
    g.dodge();
    g.tick(.1, 0, 0, 0);
  }
  assert.ok(g.interrupts() > stops + 100);
  assert.equal(g.hp(), hp);
  assert.equal(g.score(), score);
  assert.equal(g.firstCounter(), 0);
});

const stations = Array.from({ length: 9 }, (_, i) => (i + 1) * 400);

function ride(g, dt, choice, crashRows = []) {
  g.steer(1);
  const stops = [];
  for (let frame = 0; frame < 300 / dt && !g.result(); ++frame) {
    if (g.atStation()) {
      const distance = g.travelled();
      stops.push(distance);
      assert.equal(g.level(), stops.length);
      assert.equal(g.medals() & (4 | 16), 0, "no finish medals at an intermediate station");
      g.steer(0);
      g.jump();
      g.route(0);
      g.tick(.1);
      assert.equal(g.travelled(), distance);
      assert.equal(g.atStation(), 1);
      const line = Array.isArray(choice) ? choice[(stops.length - 1) % choice.length] : choice;
      const next = line === 2 ? (stops.length % 2 ? 3 : 4) : stops.length % 3;
      assert.equal(g.nextDistrict(line), next);
      g.route(line);
      assert.equal(g.level(), stops.length + 1);
      assert.equal(g.district(), next);
      assert.equal(g.fast(), Number(line === 2));
      assert.equal(g.protectedCart(), Number(line === 1));
    }
    const row = g.row();
    const lanes = [0, 1, 2];
    if (crashRows.includes(row)) {
      g.steer(lanes.find(l => g.item(row, l) >= 2));
    } else {
      const ticket = lanes.find(l => g.item(row, l) === 1);
      g.steer(ticket ?? g.sealLane(row));
      if (g.hurdleSoon()) g.jump();
    }
    g.tick(dt);
  }
  return stops;
}

test("cinder: local and express routes, seals, jump cues, idle losses and replay", () => {
  const g = load("cinder-run");
  for (let seed = 1; seed <= 50; seed++) {
    for (const choice of [1, 2]) {
      g.init(seed);
      g.tick(.1);
      assert.equal(g.travelled(), 0);
      assert.equal(g.level(), 1);
      assert.equal(g.levels(), 10);
      assert.deepEqual(ride(g, 1 / (seed % 2 ? 60 : 25), choice), stations);
      assert.equal(g.result(), 1);
      assert.equal(g.level(), 10);
      assert.equal(g.travelled(), 4000);
      assert.equal(g.lives(), 3);
      assert.equal(g.collected(), 166);
      assert.equal(g.cleared(), 34);
      assert.equal(g.stamped(), g.sealCount());
      assert.equal(g.sealCount(), 34);
      assert.equal(g.cleanCount(), 10);
      assert.equal(g.score(), choice === 1 ? 42280 : 65960);
      assert.equal(g.medals(), choice === 1 ? 15 : 31);
      assert.equal(g.hurdleSoon(), 0);
    }
    g.init(seed);
    g.steer(1);
    for (let i = 0; i < 700; ++i) g.tick(.05);
    assert.equal(g.result(), -1);
    assert.equal(g.lives(), 0);
    assert.ok(g.travelled() < g.total());
  }
});

test("cinder: a starting shield, mixed lines and the Postmaster maximum stay within the manifest", () => {
  const g = load("cinder-run");
  g.init(17, 1);
  assert.equal(g.protectedCart(), 1);
  assert.deepEqual(ride(g, .02, [1, 2], [4, 5]), stations);
  assert.equal(g.saves(), 1);
  assert.equal(g.lives(), 2);
  assert.equal(g.district(), 0);
  g.init(17, 2);
  assert.equal(g.protectedCart(), 0);
  assert.equal(g.sealPoints(), 275);
  ride(g, .02, 2);
  assert.equal(g.score(), 69360);
  g.init(17);
  assert.equal(g.sealPoints(), 175);
  ride(g, .02, [2, 1]);
  assert.equal(g.district(), 3);
  assert.equal(g.expressCount(), 5);
  assert.equal(g.medals() & 16, 0);
});

test("cinder: a fatal last obstacle stops the recap at the finish without a victory", () => {
  const g = load("cinder-run");
  for (const fps of [24, 30, 60]) {
    g.init(12);
    assert.deepEqual(ride(g, 1 / fps, 2, [20, 21, g.rows() - 1]), stations);
    assert.equal(g.result(), -1);
    assert.equal(g.travelled(), g.total());
    assert.equal(g.medals() & (4 | 16), 0);
  }
});

test("cinder: a shield lasts one hit, including on a checkpoint or the finish", () => {
  const g = load("cinder-run");
  g.init(12);
  assert.deepEqual(ride(g, .02, 1, [39, g.rows() - 1]), stations);
  assert.equal(g.result(), 1);
  assert.equal(g.saves(), 2);
  assert.equal(g.lives(), 3);
  assert.equal(g.cleanCount(), 8);
  g.init(12);
  ride(g, .02, 1, [20, 21]);
  assert.equal(g.lives(), 2);
  assert.equal(g.saves(), 1);
  g.init(12);
  ride(g, .02, 2, [20, 21]);
  assert.equal(g.lives(), 1);
  assert.equal(g.saves(), 0);
});

function flight(g, dt, target) {
  const level = g.level();
  assert.equal(g.playing(), 0);
  assert.equal(g.gates(), 0);
  assert.equal(g.banked(), 0);
  g.steer(0);
  g.tick(.1);
  assert.equal(g.lane(), 1);
  assert.equal(g.gates(), 0);
  g.takeOff();
  for (let t = 0; t < 45 / dt && g.playing(); ++t) {
    const gate = g.gates();
    const wanted = target(gate);
    const lane = [0, 1, 2].find(l => g.item(gate, l) === wanted);
    assert.notEqual(lane, undefined);
    g.steer(lane);
    g.tick(dt);
  }
  assert.ok(g.result() || g.level() === level + 1);
}

test("courier: ten flights with increasing quotas, full deliveries and one final victory", () => {
  const g = load("canyon-courier");
  for (let seed = 1; seed <= 50; seed++) {
    g.init(seed);
    assert.equal(g.levels(), 10);
    let mail = 0;
    for (let level = 1; level <= 10; level++) {
      assert.equal(g.level(), level);
      assert.equal(g.result(), 0);
      assert.equal(g.medals() & 4, 0);
      assert.equal(g.quota(), [3, 4, 6, 6, 8, 9, 10, 10, 12, 15][level - 1]);
      mail += g.posts() * 3;
      flight(g, 1 / (seed % 2 ? 60 : 24), gate => gate % 4 !== 3 ? 1 : g.cargo() === 6 ? 3 : 0);
      assert.equal(g.mail(), mail);
    }
    assert.equal(g.result(), 1);
    assert.equal(g.lives(), 3);
    assert.equal(g.mail(), 180);
    assert.equal(g.medals(), 7);
    g.takeOff();
    g.tick(0.1);
    assert.equal(g.score(), 66450);
  }
});

test("courier: unbanked mail fails the quota, storms cost lives and a cleared flight repairs one", () => {
  const g = load("canyon-courier");
  g.init(7);
  flight(g, .02, gate => gate % 4 === 3 ? 0 : 1);
  assert.equal(g.result(), -1);
  assert.equal(g.cargo(), 6);
  assert.equal(g.mail(), 0);
  assert.equal(g.medals(), 0);
  g.init(7);
  flight(g, .02, gate => gate === 1 || gate === 2 ? 2 : gate % 4 === 3 ? 3 : 1);
  assert.equal(g.level(), 2);
  assert.equal(g.lives(), 2);
  assert.equal(g.medals(), 1);
  flight(g, .02, gate => gate ? 2 : 1);
  assert.equal(g.lives(), 0);
  assert.equal(g.result(), -1);
  assert.equal(g.medals(), 1);
  g.init(7);
  assert.equal(g.level(), 1);
  assert.equal(g.score(), 0);
  assert.equal(g.lives(), 3);
});

// Solve from the visible tiles alone. Prune rotations pointing off the
// board or disagreeing with the two already-placed neighbors.
function solve(g) {
  const side = g.side(), count = side * side;
  const board = [];
  const moves = [];
  function search(i, budget) {
    if (i === count) {
      const reached = new Set([0]);
      for (const at of reached) {
        [-side, 1, side, -1].forEach((delta, direction) => {
          if (board[at] & (1 << direction)) reached.add(at + delta);
        });
      }
      return reached.size === count;
    }
    let mask = g.mask(i);
    for (let n = 0; n <= Math.min(budget, i ? 3 : 0); n++) {
      if (!!(mask & 1) === !!(board[i - side] & 4) &&
          !!(mask & 8) === !!(i % side && board[i - 1] & 2) &&
          !(i % side === side - 1 && mask & 2) && !(i >= count - side && mask & 4)) {
        board[i] = mask;
        moves[i] = n;
        if (search(i + 1, budget - n)) return true;
      }
      mask = ((mask << 1) | (mask >> 3)) & 15;
      if (mask === g.mask(i)) break;
    }
    return false;
  }
  assert.ok(search(0, g.remaining() - (6 - Math.floor((g.level() - 1) / 2))));
  return moves;
}

test("grove: ten solvable boards per seed, 5x5 expansion, fixed seed tile, loss and replay", () => {
  const g = load("lantern-grove");
  for (let seed = 1; seed <= 100; seed++) {
    g.init(seed);
    assert.equal(g.levels(), 10);
    for (let level = 1; level <= 10; ++level) {
      g.advance();
      assert.equal(g.level(), level);
      assert.equal(g.side(), level <= 5 ? 4 : 5);
      const count = g.side() ** 2;
      assert.ok(g.lights() < count);
      const before = g.remaining();
      g.turn(0);
      g.turn(count);
      assert.equal(g.remaining(), before);
      solve(g).forEach((count, index) => {
        for (let n = 0; n < count; n++) g.turn(index);
      });
      assert.equal(g.lights(), count);
      assert.equal(g.cleared(), 1);
      assert.equal(g.result(), Number(level === 10));
      assert.equal(g.medals(), level === 10 ? 7 : 3);
      g.advance();
    }
    assert.equal(g.result(), 1);
    assert.equal(g.medals(), 7);
    assert.equal(g.score(), 7000);
  }
  g.init(8);
  for (let n = 0; n < 12; n++) g.turn(1);
  assert.equal(g.result(), -1);
  assert.equal(g.remaining(), 0);
  assert.equal(g.medals(), 0);
});
