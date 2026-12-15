import { useRef } from "react";
import type { ArcadeGameProps } from "../registry";
import NativeCabinet, { type Engine } from "../native/NativeCabinet";
import "./grove.css";
import source from "./engine.wasm?url";

interface Grove extends Engine {
  level(): number;
  levels(): number;
  side(): number;
  remaining(): number;
  lights(): number;
  cleared(): number;
  mask(i: number): number;
  powered(i: number): number;
  advance(): void;
  turn(i: number): void;
}

const art = "/assets/games/lantern-grove/";
const sides = ["north", "east", "south", "west"];

export default function LanternGrove(props: ArcadeGameProps) {
  const tiles = useRef<HTMLDivElement>(null);
  function controls(g: Grove, code: string) {
    const directions: Record<string, number> = { ArrowUp: -g.side(), ArrowRight: 1, ArrowDown: g.side(), ArrowLeft: -1 };
    if (!tiles.current || g.cleared() || !(code in directions)) return;
    const cells = Array.from(tiles.current.querySelectorAll("button"));
    const current = cells.findIndex(cell => cell === document.activeElement);
    const next = current < 0 ? 1 : (current + directions[code] + cells.length) % cells.length;
    cells[next].focus({ preventScroll: true });
  }
  return <NativeCabinet<Grove> {...props} source={source} controls={controls}
    stats={g => ({ groves: g.level() - (g.cleared() ? 0 : 1), turns: g.remaining() })}
    summary={g => `Groves lit: ${g.level() - (g.cleared() ? 0 : 1)}/${g.levels()} · ${g.lights()}/${g.side() ** 2} tiles connected`}
    medals={["first-light", "light-touch", "dawn"]}>
    {(g, act) => <div className="grove relative flex h-full flex-col bg-[#192d22]">
      <img className="pointer-events-none absolute left-0 top-0 h-full w-1/2 object-cover object-left opacity-30" src={`${art}grove.svg`} alt="" />
      <img className="pointer-events-none absolute right-0 top-0 h-full w-1/2 object-cover object-right opacity-30" src={`${art}grove.svg`} alt="" />
      <div className="relative flex h-14 shrink-0 items-center gap-3 pl-3 font-mono text-xs font-medium sm:gap-8 sm:pl-6 sm:text-base">
        <span className="text-[#ffdb76]">{g.score().toString().padStart(4, "0")}</span>
        <span>GROVE {g.level()}/{g.levels()}</span>
        <span className="hidden sm:block">{g.lights()}/{g.side() ** 2} LIT</span>
      </div>
      <div className="relative grid min-h-0 flex-1 place-items-center">
        <div ref={tiles} inert={!!g.cleared()} style={{ gridTemplateColumns: `repeat(${g.side()}, minmax(0, 1fr))` }}
          className="grove-board grid gap-1 rounded-2xl bg-[#101e16] p-2 shadow-xl">
          {Array.from({ length: g.side() ** 2 }, (_, i) => {
            const mask = g.mask(i);
            const powered = !!g.powered(i);
            const fixed = !i || mask === 15;
            const paths = sides.filter((_, side) => mask & (1 << side));
            const icon = !i ? "seed" : paths.length === 1 ? "lantern" : null;
            return <button key={i} aria-disabled={fixed} aria-label={`${icon ?? "Branch"} ${i + 1}, ${powered ? "lit" : "dark"}, ${paths.join(", ")}`}
              className={`relative aspect-square touch-manipulation rounded-lg focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-white ${
                powered ? "bg-[#475e38]" : "bg-[#2a4031]"
              } ${fixed ? "cursor-default" : "transition-colors hover:bg-[#5b7042]"}`}
              onClick={() => { if (!fixed) act(() => g.turn(i)); }}>
              <span className={`pointer-events-none absolute inset-0 transition-[filter] ${powered ? "" : "brightness-[.72] saturate-[.25]"}`}>
                {sides.map((side, d) => mask & (1 << d) ? <img key={side} alt="" className="absolute inset-0 size-full" src={`${art}branch.svg`} style={{ transform: `rotate(${90 * d}deg)` }} /> : null)}
                {icon && <img src={`${art}${icon}.svg`} className="absolute inset-[18%] size-[64%]" alt="" />}
              </span>
            </button>;
          })}
        </div>
        {!!g.cleared() && !g.result() && <button autoFocus className="absolute rounded-full bg-[#ffdc77] px-6 py-3 font-display text-xl font-bold text-foreground shadow-xl"
          onClick={() => act(() => g.advance())}>Grove lit! Next: {g.level() + 1}/{g.levels()} →</button>}
      </div>
      <div className="relative flex min-h-14 shrink-0 items-center justify-center gap-3 px-3 text-center text-xs sm:text-base">
        <span>Turn the branches to light every tile.</span>
        <strong className="shrink-0 rounded-full bg-[#ffdc77] px-3 py-1.5 text-foreground" aria-live="polite">{g.remaining()} turns</strong>
      </div>
    </div>}
  </NativeCabinet>;
}
