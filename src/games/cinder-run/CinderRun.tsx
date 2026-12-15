import { useState } from "react";
import type { ArcadeGameProps } from "../registry";
import NativeCabinet, { type Engine } from "../native/NativeCabinet";
import YardCanvas from "../rail-yard/YardCanvas";
import Dispatch, { Choice } from "../rail-yard/Dispatch";
import { districts } from "../rail-yard/districts";
import type { Yard } from "../rail-yard/yard";
import source from "./engine.wasm?url";

interface Cart extends Engine {
  travelled(): number;
  x(): number;
  height(): number;
  feedbackTime(): number;
  laneWidth(): number;
  lane(): number;
  row(): number;
  rows(): number;
  total(): number;
  level(): number;
  levels(): number;
  sealCount(): number;
  collected(): number;
  lives(): number;
  chain(): number;
  cleared(): number;
  playing(): number;
  district(): number;
  nextDistrict(choice: number): number;
  sealPoints(): number;
  atStation(): number;
  fast(): number;
  protectedCart(): number;
  saves(): number;
  absorbed(): number;
  expressCount(): number;
  cleanCount(): number;
  flawless(): number;
  legFares(): number;
  legStamps(): number;
  arrival(): number;
  sealLane(row: number): number;
  stamped(): number;
  gain(): number;
  route(choice: number): void;
  item(row: number, lane: number): number;
  ahead(row: number): number;
  hurdleSoon(): number;
  steer(lane: number): void;
  jump(): void;
  tick(seconds: number): void;
}

const art = ["cart", "ticket", "freight", "hurdle", "seal"];
const medals = ["fare-paid", "air-time", "terminus", "stamp-book", "no-brakes"];
const keys = ["KeyA", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyW", "Digit1", "Digit2"];
const horizon = .29;

function paint(yard: Yard, g: Cart) {
  const distance = g.travelled();
  const x = g.x(), y = g.height();
  const cartZ = 7.4;
  const span = Math.max(1.04, 1.18 / yard.aspect);
  yard.begin(x * .55, 3.82 + y * .19, span, horizon, distance, g.district());
  for (let i = Math.max(0, g.row() - 1); i < g.rows() && g.ahead(i) < 64; ++i) {
    const z = cartZ + g.ahead(i);
    if (z <= 0) continue;
    for (let lane = 0; lane < 3; ++lane) {
      const track = (lane - 1) * g.laneWidth();
      switch (g.item(i, lane)) {
        case 1:
          if (i < g.row()) break;
          yard.shadow(track, z, 1.5, 1);
          yard.decal("ticket", track, 1.32 + .13 * Math.sin(distance * .4), z, 1.6, 1.07,
            .46 * Math.sin(distance * .3), -.14);
          break;
        case 2:
          yard.shadow(track, z, 2.55, 1);
          yard.decal("hurdle", track, .48, z, 2.4, .96);
          if (i >= g.row() && g.sealLane(i) === lane) {
            yard.decal("seal", track, 2.1, z, 1.38, 1.62, .3 * Math.sin(distance * .4));
          }
          break;
        case 3:
          if (i < g.row() && Math.abs(track - x) < 2.1) break;
          yard.block("#682e21", track, 1.5, z + 1.35, 2.41, 3, 2.7);
          yard.decal("freight", track, 1.5, z - .02, 2.42, 3);
          yard.block("#38241b", track, 3.02, z + 1.35, 2.5, .14, 2.85);
          break;
      }
    }
  }
  // The inspection cart is built around the illustrated number plate.
  yard.shadow(x, cartZ, 2, 2);
  yard.block("#ad4322", x, y + .75, cartZ, 1.63, .98, 1.9);
  yard.decal("cart", x, y + .75, cartZ - .96, 1.65, 1.02);
  yard.block("#f2a338", x, y + 1.22, cartZ, 1.74, .12, 1.98);
  yard.block("#42271c", x, y + 1.29, cartZ, 1.48, .06, 1.73);
  yard.block("#724633", x, y + 1.43, cartZ, .88, .35, .64);
  yard.block("#35251d", x, y + 1.66, cartZ, .58, .57, .52);
  yard.block("#f6ac33", x, y + 1.99, cartZ, .94, .11, .93);
  yard.block("#f7bf44", x, y + 2.13, cartZ, .69, .24, .7);
  yard.block("#a95826", x, y + 2.27, cartZ, .12, .09, .67);
  for (const side of [-1, 1]) {
    yard.block("#f26528", x + side * .34, y + 1.52, cartZ - .33, .16, .33, .1);
    for (const axle of [-.65, .65]) {
      yard.block("#30231c", x + side * .68, y + .21, cartZ + axle, .23, .42, .52);
    }
  }
  yard.render();
}

function control(g: Cart, key: string) {
  if (key === "Digit1" || key === "Digit2") g.route(Number(key.slice(-1)));
  else if (key === "KeyA" || key === "ArrowLeft") g.steer(g.lane() - 1);
  else if (key === "KeyD" || key === "ArrowRight") g.steer(g.lane() + 1);
  else if (!g.playing()) g.steer(1);
  else g.jump();
}

function Station({ game, choose }: { game: Cart; choose: (n: number) => void }) {
  return <Dispatch fork district={game.district()} title={`Level ${game.level()} clear · Pick your route`}
    detail={`${game.travelled()} m · ${game.legFares()} tickets · ${game.legStamps()} seals${game.flawless() ? " · Clean leg +200" : ""}`}>
    <Choice number={1} destination={game.nextDistrict(1)} label="Local" description="Block one crash on the next leg. Keep your ticket chain." onChoose={() => choose(1)} />
    <Choice number={2} destination={game.nextDistrict(2)} label="Express" description="Double ticket points. Ride 18% faster without a shield." accent onChoose={() => choose(2)} />
  </Dispatch>;
}

export default function CinderRun(props: ArcadeGameProps) {
  const [ready, setReady] = useState(false);
  return <NativeCabinet<Cart> {...props} source={source} medals={medals}
    stats={g => ({ kit: props.kit ?? 0, level: g.level(), metres: Math.floor(g.travelled()), tickets: g.collected(), hurdles: g.cleared(),
      seals: g.stamped(), express_legs: g.expressCount(), clean_legs: g.cleanCount(), shield_saves: g.saves() })}
    summary={g => `${g.result() === 1 ? "Line complete" : `Level ${g.level()}/${g.levels()}`} · ${Math.floor(g.travelled())} m · ${g.stamped()}/${g.sealCount()} seals · ${g.cleanCount()} clean legs`}
    active={g => ready && !!g.playing() && !g.atStation()}
    keys={keys} controls={(g, key) => { if (ready) control(g, key); }}
    tick={(g, dt, tone) => {
      const hull = g.lives(), seals = g.stamped(), saves = g.saves();
      g.tick(dt);
      if (g.lives() < hull) tone(210, 42);
      if (g.stamped() > seals) tone(630, 1260);
      if (g.saves() > saves) tone(220, 440);
    }}>
    {(g, act) => <div className="relative h-full overflow-hidden bg-[#b24b28]">
      <YardCanvas slug="cinder-run" ready={setReady} art={art} horizon={horizon} district={g.district()} paint={yard => paint(yard, g)} />
      {ready && <>
        <div className={`pointer-events-none absolute inset-0 border-[10px] ${g.absorbed() ? "border-[#ffc144]" : "border-terra"}`} style={{ opacity: Math.max(0, -g.feedbackTime() * 2) }} />
        <div className="absolute left-3 top-3 flex h-9 items-center gap-2 rounded-full bg-[#291e16]/90 px-3 font-mono text-[11px] sm:left-5 sm:gap-3 sm:text-sm">
          <span className="text-[#ffce65]">LV {g.level()}/{g.levels()}</span>
          <span>{Math.floor(g.travelled())} m</span>
          <span className="text-[#ffb34f]" aria-label={`${g.lives()} lives`}>{"♥".repeat(g.lives())}</span>
          <span className="hidden text-[#ffdfa2] sm:block">{districts[g.district()].name}</span>
        </div>
        <div className="absolute inset-x-4 top-14 flex items-start justify-between font-mono font-bold text-white [text-shadow:0_2px_4px_#301d16] sm:inset-x-6">
          <div className="flex items-baseline gap-1 text-xl sm:text-3xl">
            {String(g.score()).padStart(5, "0")}
            {g.feedbackTime() > 0 && <span className="text-xs text-[#ffe08d]">+{g.gain()}</span>}
          </div>
          <div className="flex items-center gap-1 rounded-full bg-[#241a13]/85 px-2.5 py-1 text-xs sm:text-sm">
            <img alt="Tickets" src="/assets/games/cinder-run/ticket.svg" className="w-6 -rotate-12" /> {g.collected()}
            <img alt="Seals" src="/assets/games/cinder-run/seal.svg" className="ml-1 h-5" /> {g.stamped()}/{g.sealCount()}
          </div>
        </div>
        {g.chain() > 1 && <span className="absolute left-3 top-[86px] rounded-full bg-foreground/80 px-3 py-1 text-xs text-[#ffe6a5] sm:left-5 sm:top-24">{g.chain()} in a row</span>}
        {(!!g.fast() || !!g.protectedCart()) && <span className="absolute right-4 top-[88px] rounded-full bg-[#ffcd68] px-3 py-1 text-xs font-bold text-foreground sm:right-6 sm:top-24">
          {g.fast() ? "Express · 2×" : "Shield · 1"}
        </span>}
        {g.feedbackTime() < 0 && <span className="absolute left-1/2 top-[40%] -translate-x-1/2 rounded-full bg-terra px-4 py-2 font-bold">{g.absorbed() ? "Shield saved you" : "−1 ♥"}</span>}
        {!!g.hurdleSoon() && g.height() < .1 && <span className="pointer-events-none absolute left-1/2 top-[20%] -translate-x-1/2 rounded-full bg-[#ffcb52] px-3 py-1 font-display text-sm font-extrabold text-foreground shadow-md sm:px-4 sm:py-1.5 sm:text-base">Jump!</span>}
        {g.arrival() > 0 && <div className="pointer-events-none absolute inset-x-0 bottom-[18%] text-center">
          <span className="rounded-full bg-foreground/90 px-4 py-1.5 font-display font-bold text-[#ffedca]">Level {g.level()} · {districts[g.district()].name}</span>
        </div>}
        {!g.playing() && <div className="absolute inset-x-0 bottom-[30%] flex justify-center">
          <div className="rounded-xl bg-[#251b13]/90 px-4 py-2 text-center">
            <p className="font-display text-lg font-bold">{g.levels()} levels · {g.total()} m</p>
            <p className="text-xs text-[#ffdfa2]">Dodge freight · Jump for red seals (+{g.sealPoints()})</p>
          </div>
        </div>}
        <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2 sm:bottom-5" inert={!!g.atStation()}>
          {["Left", g.playing() ? "Jump" : "Start", "Right"].map((label, i) => (
            <button key={i} aria-label={label} onClick={event => { act(() => control(g, ["ArrowLeft", "Space", "ArrowRight"][i])); event.currentTarget.blur(); }}
              className={`h-12 touch-manipulation rounded-full px-5 font-display font-extrabold shadow-md active:scale-95 ${i === 1 ? "bg-[#ffca57] text-foreground" : "bg-[#241a13]/90"}`}>
              {label}
              <span className="ml-2 hidden font-mono text-xs font-medium sm:inline">{["←", "SPACE", "→"][i]}</span>
            </button>
          ))}
        </div>
        <div aria-hidden className="absolute inset-x-3 bottom-1 flex gap-1 sm:inset-x-6 sm:bottom-2">
          {Array.from({ length: g.levels() }, (_, index) => <div key={index} className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/70">
            <div className="h-full bg-[#ffd270]" style={{ width: `${Math.min(100, Math.max(0, 100 * (g.travelled() * g.levels() / g.total() - index)))}%` }} />
          </div>)}
        </div>
        {!!g.atStation() && <Station game={g} choose={n => act(() => g.route(n))} />}
      </>}
    </div>}
  </NativeCabinet>;
}
