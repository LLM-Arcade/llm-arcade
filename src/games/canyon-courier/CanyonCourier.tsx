import type { ArcadeGameProps } from "../registry";
import NativeCabinet, { type Engine } from "../native/NativeCabinet";
import source from "./engine.wasm?url";

interface Flight extends Engine {
  tick(seconds: number): void;
  steer(lane: number): void;
  height(): number;
  lane(): number;
  lives(): number;
  cargo(): number;
  gates(): number;
  mail(): number;
  x(column: number): number;
  item(column: number, lane: number): number;
  notice(): number;
}
const art = "/assets/games/canyon-courier/";
const objects = ["", "letter", "storm", "post"];
const lanes = ["High", "Middle", "Low"];
const top = (lane: number) => `${(lane + 0.5) * 100 / 3}%`;

function controls(game: Flight, code: string) {
  if (code === "ArrowUp" || code === "KeyW") game.steer(game.lane() - 1);
  if (code === "ArrowDown" || code === "KeyS") game.steer(game.lane() + 1);
}

export default function CanyonCourier(props: ArcadeGameProps) {
  return <NativeCabinet<Flight> {...props} source={source} medals={["first-post", "full-bag", "sunset"]}
    stats={g => ({ delivered: g.mail(), lives: g.lives() })} controls={controls} tick={(g, dt) => g.tick(dt)}>
    {(g, act) => {
      const passed = g.gates();
      const flight = g.lane() - g.height();
      const sprites = [];
      for (let i = Math.max(0, passed - 2); i < Math.min(40, passed + 5); ++i) {
        for (let row = 0; row < 3; ++row) {
          const kind = objects[g.item(i, row)];
          if (kind) sprites.push(
            <img key={`${i}-${row}`} src={`${art}${kind}.svg`} alt={kind}
              className="pointer-events-none absolute max-h-[29%] -translate-x-1/2 -translate-y-1/2 object-contain"
              style={{ left: `${g.x(i) / 10}%`, top: top(row), width: kind === "letter" ? "clamp(34px,7%,90px)" : "clamp(44px,10%,124px)" }} />,
          );
        }
      }
      return <div className="flex h-full flex-col bg-[#42271e]">
        <div className="flex h-14 shrink-0 items-center gap-2 pl-3 font-mono text-xs font-bold sm:gap-6 sm:pl-6 sm:text-base">
          <span className="text-[#ffcf78]">{g.score().toString().padStart(5, "0")}</span>
          <span className="flex items-center gap-1"><img src={`${art}letter.svg`} alt="Mail" className="w-6" />{g.cargo()}/6</span>
          <span className="text-[#ff916c]" aria-label={`${g.lives()} lives`}>{"♥".repeat(g.lives())}</span>
          <span className="hidden sm:inline">POST {Math.min(10, Math.floor(passed / 4) + 1)}/10</span>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#ffdfa1]">
          <img src={`${art}valley.svg`} alt="" className="pointer-events-none absolute inset-0 h-full w-full opacity-70" />
          {lanes.map((lane, i) => <button key={lane} aria-label={`${lane} lane`} aria-pressed={g.lane() === i}
            onClick={() => act(() => g.steer(i))}
            className="relative block h-1/3 w-full touch-manipulation border-b border-dashed border-[#562917]/25 text-left aria-pressed:bg-white/20">
            <span className={`ml-2 font-mono text-base text-[#592f1b] ${g.lane() === i ? "" : "opacity-40"}`}>›</span>
          </button>)}
          {sprites}
          <img alt="Mail plane" draggable={false} src={`${art}plane.svg`} className="pointer-events-none absolute left-[18%] max-h-[31%] w-[clamp(62px,16%,200px)] object-contain"
            style={{ top: top(g.height()), transform: `translate(-50%,-50%) rotate(${flight * 9}deg)` }} />
          {g.notice() !== 0 && g.x(passed - 1) > 0 && <span key={passed}
            className="stamp-in pointer-events-none absolute left-[23%] top-2 rounded-full bg-foreground px-3 py-1 font-mono text-xs text-white">
            {g.notice() < 0 ? "Storm! −1 ♥" : `+${g.notice()}`}
          </span>}
        </div>
        <div className="flex min-h-12 flex-wrap items-center justify-center gap-x-4 gap-y-1 px-2 py-2 text-xs font-semibold sm:gap-x-7 sm:text-sm">
          <span className="w-full text-center sm:w-auto">Tap a lane or use ↑ ↓</span>
          {["Collect", "Avoid", "Deliver"].map((label, i) => <span key={label} className="flex items-center gap-1">
            <img className="size-6" src={`${art}${objects[i + 1]}.svg`} alt="" />{label}
          </span>)}
        </div>
      </div>;
    }}
  </NativeCabinet>;
}
