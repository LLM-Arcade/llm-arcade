import { useRef, useState, type PointerEvent } from "react";
import type { ArcadeGameProps } from "../registry";
import NativeCabinet, { type Engine } from "../native/NativeCabinet";
import YardCanvas from "../rail-yard/YardCanvas";
import Dispatch, { Choice } from "../rail-yard/Dispatch";
import { districts } from "../rail-yard/districts";
import { paintDepot } from "./render";
import source from "./engine.wasm?url";

export interface Depot extends Engine {
  viewport(aspect: number): void;
  horizon(): number;
  viewHeight(): number;
  eye(): number;
  position(): number;
  time(): number;
  count(): number;
  scale(i: number): number;
  kind(i: number): number;
  depth(i: number): number;
  x(i: number): number;
  reaction(i: number): number;
  wave(): number;
  district(): number;
  atJunction(): number;
  nextDistrict(choice: number): number;
  districtBoss(district: number): number;
  route(choice: number): void;
  dodgeDirection(): number;
  dodge(): void;
  bossHp(): number;
  bossHealthMax(): number;
  defeated(): number;
  interrupts(): number;
  firstCounter(): number;
  warning(): number;
  hitsNeeded(): number;
  silence(): number;
  wide(): number;
  swept(): number;
  swap(): void;
  required(): number;
  freeze(): number;
  left(): number;
  hp(): number;
  down(): number;
  combo(): number;
  best(): number;
  energy(): number;
  playing(): number;
  shop(): number;
  rank(perk: number): number;
  limit(perk: number): number;
  special(): number;
  damage(): number;
  pulse(): number;
  impact(): number;
  flash(): number;
  cursorX(): number;
  cursorY(): number;
  aim(x: number, y: number): void;
  trigger(down: number): void;
  burst(): void;
  upgrade(choice: number): void;
  tick(dt: number, strafe: number, dx: number, dy: number): void;
}

const art = ["face", "coat", "flare", "keeper", "bell", "switchjack", "stoker"];
const guardians: Record<number, string> = { 4: "Bellkeeper", 5: "Switchjack", 6: "Stoker" };
const keys = ["KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyE", "KeyQ", "Digit1", "Digit2", "Digit3", "Digit4"];
const medals = ["night-shift", "century", "last-train", "bell-breaker", "twenty-deep"];
const perks: Record<number, [string, (rank: number) => string]> = {
  1: ["Hot glass", () => "+1 damage in both modes"],
  2: ["Quick sparks", () => "Faster follow-up shots"],
  3: ["Second wind", () => "+35 health and full pulse"],
  4: ["Siphon", rank => `Heal ${rank * 3} HP every 5 chain kills`],
  5: ["Still time", rank => `Freeze the horde for ${(rank * .9).toFixed(1)}s on pulse`],
  6: ["Short fuse", rank => `Charge pulse in ${8 - rank} kills`],
};

function PerkStop({ game: g, choose }: { game: Depot; choose: (slot: number) => void }) {
  const next = g.wave() + 1;
  const district = g.district();
  if (g.atJunction()) return <Dispatch fork district={district} title="Choose your line"
    detail={`${g.hp()} HP · ${g.energy()}/${g.required()} pulse · Next boss on wave ${next + 2}`}>
    {[1, 2].map(route => {
      const destination = g.nextDistrict(route);
      return <Choice key={route} number={route} destination={destination} accent={route === 2}
        label={guardians[g.districtBoss(destination)]} onChoose={() => choose(route)}
        description={route === 1 ? "Local · Recover 15 HP." : "Express · Refill your pulse."} />;
    })}
  </Dispatch>;
  return <Dispatch district={district} title={`Wave ${g.wave()} clear`}
    detail={`${g.hp()} HP · ${g.down()} down · Pick a perk for ${next % 3 === 0 ? guardians[g.districtBoss(district)] : `wave ${next}`}.`}>
    {[1, 2, 3, g.special()].map((perk, i) => {
      if (!perk) return null;
      const [name, describe] = perks[perk];
      const nextRank = g.rank(perk) + 1;
      const maxed = nextRank > g.limit(perk);
      return <Choice key={perk} number={i + 1} accent={i === 3} disabled={maxed} onChoose={() => choose(i + 1)}
        label={`${name}${perk === 3 || maxed ? "" : ` ${nextRank}`}`} description={maxed ? "Fully upgraded" : describe(nextRank)} />;
    })}
  </Dispatch>;
}

function BossBar({ game: g }: { game: Depot }) {
  const warning = g.warning() > 0;
  const hits = g.hitsNeeded();
  const kind = g.kind(0);
  const counter = kind === 5 ? (g.dodgeDirection() ? "Sidestep or pulse" : "Clear! Hold position")
    : kind === 6 ? "Fan hit or pulse to stop +4" : `Silence: ${hits} hit${hits === 1 ? "" : "s"} or pulse`;
  return <div className="absolute left-1/2 top-[51px] w-[88%] max-w-xs -translate-x-1/2 rounded-xl bg-[#291b13]/95 px-3 py-1.5 min-[1100px]:top-3 min-[1100px]:py-2">
    <div className="flex items-center gap-2 text-xs font-bold">
      <img alt="" className="size-4" src={`/assets/games/dead-end-depot/${kind === 4 ? "bell" : guardians[kind].toLowerCase()}.svg`} />
      <span className="flex-1">{guardians[kind]}</span>
      <span className="font-mono text-[#ffcd70]">{g.bossHp()} / {g.bossHealthMax()}</span>
    </div>
    <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/20">
      <div className="h-full bg-[#ff723d]" style={{ width: `${100 * g.bossHp() / g.bossHealthMax()}%` }} />
    </div>
    {(warning || g.silence() > 0) && <p className="mt-1 text-center text-[11px] font-bold leading-tight text-[#ffdb77] sm:text-sm">
      {warning ? `${counter} · ${g.warning().toFixed(1)}s` : g.firstCounter() ? "Countered! +150" : "Countered!"}
    </p>}
  </div>;
}

export default function DeadEndDepot(props: ArcadeGameProps) {
  const [ready, setReady] = useState(false);
  const down = useRef(new Set<string>());
  const pointer = useRef<number | null>(null);
  const axis = (plus: string, minus: string) => Number(down.current.has(plus)) - Number(down.current.has(minus));
  return <NativeCabinet<Depot> {...props} source={source} medals={medals}
    stats={g => ({ kit: props.kit ?? 0, wave: g.wave(), zombies: g.down(), best_chain: g.best(), bosses: g.defeated(), interrupts: g.interrupts(), fan_kills: g.swept() })}
    summary={g => `Wave ${g.wave()} · ${g.down()} down · Best chain ${g.best()} · ${g.defeated()} bosses`}
    active={g => ready && !g.shop() && (!!g.playing() || down.current.size > 0)}
    keys={keys}
    controls={(g, key) => {
      if (!ready) return;
      if (g.shop()) {
        if (key.startsWith("Digit")) chooseStop(g, Number(key.slice(-1)));
        return;
      }
      down.current.add(key);
      if (key === "Space") g.trigger(1);
      if (key === "KeyE") g.burst();
      if (key === "KeyQ") g.swap();
    }}
    release={(g, key) => {
      if (!key) {
        down.current.clear();
        pointer.current = null;
        g.trigger(0);
      } else {
        down.current.delete(key);
        if (key === "Space" && pointer.current === null) g.trigger(0);
      }
    }}
    tick={(g, dt, tone) => {
      const flash = g.flash(), hp = g.hp(), bell = g.warning();
      g.tick(dt, axis("KeyD", "KeyA"), axis("ArrowRight", "ArrowLeft"), axis("ArrowDown", "ArrowUp"));
      if (g.flash() > flash) tone(g.wide() ? 255 : 390, 85);
      if (!bell && g.warning()) tone(730, 475);
      if (hp > g.hp()) tone(155, 38);
      if (g.shop()) {
        down.current.clear();
        pointer.current = null;
      }
    }}>
    {(g, act) => {
      const aim = (e: PointerEvent<HTMLDivElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        g.aim((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      };
      const release = (e: PointerEvent<HTMLDivElement>) => {
        if (pointer.current !== e.pointerId) return;
        pointer.current = null;
        g.trigger(Number(down.current.has("Space")));
      };
      const firing = g.flash() > 0;
      const charged = g.energy() === g.required();
      const wide = !!g.wide();
      return <div className="relative h-full overflow-hidden bg-[#af5031]">
        <YardCanvas slug="dead-end-depot" art={art} horizon={g.horizon()} district={g.district()} ready={setReady} paint={yard => paintDepot(yard, g)} />
        {ready && <>
          <div role="application" aria-label="Aim and fire" tabIndex={0} inert={!!g.shop()}
            className="absolute inset-0 touch-none cursor-none outline-none"
            onPointerDown={e => {
              if (e.button !== 0 || pointer.current !== null) return;
              e.currentTarget.focus({ preventScroll: true });
              e.currentTarget.setPointerCapture(e.pointerId);
              pointer.current = e.pointerId;
              aim(e);
              act(() => g.trigger(1));
            }}
            onPointerMove={e => {
              if (pointer.current !== e.pointerId && !(pointer.current === null && e.pointerType === "mouse")) return;
              if (g.playing()) aim(e);
              else act(() => aim(e));
            }}
            onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
            <div className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size]">
              <div className="absolute bottom-[-4%] left-1/2 h-[32%] w-[45%] origin-bottom motion-reduce:transform-none"
                style={{ transform: `translate(${(g.cursorX() - .5) * 35 - 12}%,${g.flash() * 105}%) rotate(${(g.cursorX() - .5) * 13}deg)` }}>
                <img src="/assets/games/dead-end-depot/gauntlet.svg" className="size-full object-contain object-left-bottom" alt="" draggable={false} />
                {firing && <img className="absolute -top-[15%] left-[7%] h-[56%]" alt="" src="/assets/games/dead-end-depot/flare.svg" />}
              </div>
              <div className="absolute inset-0 border-[12px] border-[#e8421b]" style={{ opacity: g.damage() * 2.6 }} />
              {g.pulse() > 0 && <div className="absolute inset-0 bg-[#ffe79d]" style={{ opacity: g.pulse() }} />}
              <div className={`absolute grid h-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 shadow-[0_0_0_1.5px_#35231b] ${wide ? "w-[22cqh] border-y-0 shadow-none" : "w-7"} ${g.impact() ? "border-[#ffbd21]" : "border-white"}`}
                style={{ left: `${100 * g.cursorX()}%`, top: `${100 * g.cursorY()}%` }}>
                <span className="flex gap-[7cqh]">
                  {wide && <span className="size-1.5 rounded-full bg-[#ffda6e] ring-1 ring-foreground" />}
                  <span className="size-1.5 rounded-full bg-white ring-1 ring-foreground" />
                  {wide && <span className="size-1.5 rounded-full bg-[#ffda6e] ring-1 ring-foreground" />}
                </span>
              </div>
              <div className="absolute left-3 top-3 flex h-9 items-center gap-3 rounded-full bg-[#221910]/90 px-3 font-mono text-xs font-medium sm:left-5 sm:gap-5 sm:px-5 sm:text-sm">
                <span className="text-[#ffce65]">WAVE {String(g.wave()).padStart(2, "0")}</span>
                <span>{g.left()} LEFT</span>
                <span className="hidden sm:block">{g.down()} DOWN</span>
                <span className="hidden text-[#f0c384] xl:block">{districts[g.district()].name}</span>
              </div>
              {g.bossHp() > 0 && <BossBar game={g} />}
              {g.freeze() > 0 && <span className="absolute bottom-[27%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#283a20] px-4 py-1 text-xs font-semibold">Time stopped · {g.freeze().toFixed(1)}s</span>}
              <div className={`absolute left-4 font-mono text-xl font-bold tabular-nums text-white [text-shadow:0_2px_3px_#3e2116] sm:left-6 sm:text-3xl ${g.bossHp() ? "bottom-[74px] min-[880px]:bottom-auto min-[880px]:top-14" : "top-14"}`}>
                {String(g.score()).padStart(6, "0")}
                {g.combo() > 1 && <span className="ml-3 text-sm text-[#ffeb9f]">{g.combo()} chain</span>}
              </div>
              <div className="absolute bottom-4 left-2 w-[30%] max-w-44 rounded-xl bg-[#231911]/90 px-2 py-2 sm:bottom-6 sm:left-5 sm:px-3">
                <div className="flex items-center justify-between font-mono text-xs"><span>HEALTH</span><strong>{g.hp()}</strong></div>
                <div className="mt-1.5 h-2 rounded-full bg-white/20"><div className="h-full rounded-full bg-[#f37648]" style={{ width: `${g.hp()}%` }} /></div>
              </div>
              {!g.playing() && <div className="absolute inset-x-0 bottom-[21%] flex justify-center">
                <div className="rounded-xl bg-[#251b13]/90 px-3 py-2 text-center">
                  <p className="font-display text-base font-bold sm:text-lg">Hold to fire · Drag to aim</p>
                  <p className="text-xs text-[#ffdfa2]">{wide ? "Fan hits up to three. Tap Fan for Ray." : "Ray rewards precision. Tap Ray for Fan."}</p>
                  <p className="mt-1 hidden text-xs text-[#ffdfa2] sm:block">A / D sidestep · Arrows aim · Space fires · Q switches · E pulses</p>
                </div>
              </div>}
            </div>
          </div>
          <div className="absolute bottom-4 right-2 flex h-12 gap-1.5 font-mono text-xs font-bold sm:bottom-6 sm:right-5 sm:gap-3" inert={!!g.shop()}>
            <button onClick={e => { act(() => g.swap()); e.currentTarget.blur(); }} aria-label={`Switch to ${wide ? "Ray" : "Fan"}`}
              className="rounded-xl bg-[#241c16]/95 px-3 text-[#ffde96] sm:px-5">
              {wide ? "FAN" : "RAY"} ⇄<span className="hidden sm:inline"> Q</span>
            </button>
            <button aria-label="Solar pulse" disabled={!charged} onClick={e => { act(() => g.burst()); e.currentTarget.blur(); }}
              className="rounded-xl bg-[#ffcf5a] px-3 text-[#34251a] disabled:bg-[#241c16]/90 disabled:text-[#fff0c9] sm:px-5">
              {charged ? "PULSE · E" : `PULSE ${g.energy()}/${g.required()}`}
            </button>
          </div>
          {!!g.dodgeDirection() && <button onClick={() => act(() => g.dodge())}
            className="absolute bottom-[21%] left-1/2 -translate-x-1/2 rounded-full bg-[#ffcd68] px-4 py-3 text-sm font-bold text-foreground">
            {g.dodgeDirection() < 0 ? "← Dodge" : "Dodge →"}
          </button>}
          {!!g.shop() && <PerkStop game={g} choose={slot => act(() => chooseStop(g, slot))} />}
        </>}
      </div>;
    }}
  </NativeCabinet>;
}

function chooseStop(game: Depot, slot: number) {
  if (game.atJunction()) game.route(slot);
  else game.upgrade(slot);
}
