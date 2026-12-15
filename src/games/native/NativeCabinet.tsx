import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { ArcadeGameProps } from "../registry";

export interface Engine {
  init(seed: number, kit?: number): void;
  score(): number;
  medals(): number;
  result(): number;
}

interface Props<T extends Engine> extends ArcadeGameProps {
  source: string;
  medals: string[];
  stats: (engine: T) => Record<string, number>;
  summary?: (engine: T) => string;
  keys?: readonly string[];
  controls: (engine: T, code: string) => void;
  release?: (engine: T, code?: string) => void;
  tick?: (engine: T, dt: number, tone: typeof chime) => void;
  // Idle 3D scenes need no GPU work until input or a resize changes the view.
  active?: (engine: T) => boolean;
  children: (engine: T, act: (action: () => void) => void) => ReactNode;
}

let muted = false;
let audio: AudioContext | undefined;

function chime(frequency: number, end = frequency) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "triangle";
  osc.frequency.value = frequency;
  osc.frequency.exponentialRampToValueAtTime(end, audio.currentTime + .11);
  gain.gain.value = 0.08;
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.24);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.25);
}

// React hosts the cabinet; game state belongs to a fresh Wasm instance for
// each mount. Only real-time games subscribe to animation frames.
export default function NativeCabinet<T extends Engine>(props: Props<T>) {
  const [engine, setEngine] = useState<T>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [quiet, setQuiet] = useState(muted);
  const [, redraw] = useState(0);
  const latest = useRef(props);
  latest.current = props;
  const realTime = !!props.tick && !!engine && (props.active?.(engine) ?? true);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await fetch(props.source, { signal: controller.signal });
      if (!response.ok) throw new Error("Game download failed");
      const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
      if (controller.signal.aborted) return;
      const game = instance.exports as unknown as T;
      game.init(crypto.getRandomValues(new Uint32Array(1))[0], props.kit ?? 0);
      setEngine(game);
    }
    load().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [props.source, props.kit, attempt]);

  const act = useCallback((action: () => void) => {
    if (!engine || paused || engine.result()) return;
    const before = engine.medals();
    const score = engine.score();
    action();
    const gained = engine.medals() & ~before;
    const host = latest.current;
    host.medals.forEach((id, i) => {
      if (gained & (1 << i)) host.onAchievement(id);
    });
    const result = engine.result();
    if (result) host.onScore({
      score: engine.score(), stats: { ...host.stats(engine), result: result === 1 ? "won" : "lost" },
      summary: host.summary?.(engine),
    });
    redraw(n => n + 1);
    if (result < 0) chime(110);
    else if (gained || result) chime(880);
    else if (score !== engine.score()) chime(660);
    else if (!host.tick) chime(330);
  }, [engine, paused]);

  const toggleSound = () => { muted = !muted; setQuiet(muted); };
  useEffect(() => {
    if (!engine) return;
    const release = () => latest.current.release?.(engine);
    const up = (event: KeyboardEvent) => latest.current.release?.(engine, event.code);
    const hide = () => {
      release();
      if (document.hidden && !engine.result()) setPaused(true);
    };
    const key = (e: KeyboardEvent) => {
      if (engine.result() || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented ||
          (e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable=true]"))) return;
      if (["KeyP", "Escape", "KeyM"].includes(e.code)) {
        if (e.repeat) return;
        if (e.code === "KeyM") toggleSound();
        else setPaused(p => !p);
      } else if (!paused && (latest.current.keys ?? ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyS"]).includes(e.code)) {
        if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
        if (!e.repeat) act(() => latest.current.controls(engine, e.code));
      } else return;
      e.preventDefault();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      release();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, [act, engine, paused]);

  useEffect(() => {
    if (!engine || !realTime || paused) return;
    let previous = performance.now();
    let frame: number;
    const animate = (now: number) => {
      act(() => latest.current.tick?.(engine, Math.min((now - previous) / 1000, 0.1), chime));
      previous = now;
      if (!engine.result()) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [engine, realTime, act, paused]);

  if (!engine) return <div className="grid h-full place-items-center text-background" role="status">
    {failed ? <button onClick={() => { setFailed(false); setAttempt(a => a + 1); }}>Game failed to load. Retry</button> : "Loading game…"}
  </div>;
  return (
    <div className="relative h-full select-none overflow-hidden bg-foreground text-background">
      <div className="h-full" inert={paused || !!engine.result()}>{props.children(engine, act)}</div>
      <div className="absolute right-12 top-3 flex gap-1" inert={paused || !!engine.result()}>
        <button className="grid size-8 place-items-center rounded-full bg-foreground/75 hover:bg-foreground" aria-label={quiet ? "Unmute" : "Mute"} onClick={toggleSound}>
          {quiet ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
        <button className="grid size-8 place-items-center rounded-full bg-foreground/75 hover:bg-foreground" aria-label="Pause" onClick={() => setPaused(true)}>
          <Pause size={16} />
        </button>
      </div>
      {paused && <div className="absolute inset-0 grid place-items-center bg-foreground/80">
        <button autoFocus className="flex items-center gap-2 rounded-full bg-card px-6 py-3 font-bold text-foreground" onClick={() => setPaused(false)}>
          <Play size={16} fill="currentColor" /> Resume
        </button>
      </div>}
    </div>
  );
}
