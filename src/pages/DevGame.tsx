// Dev-only playtest shell for Track-A cabinets whose DB row is still
// coming_soon. Mounted at /dev/:slug behind import.meta.env.DEV.

import { Suspense, useState } from "react";
import { useParams } from "react-router-dom";
import { gameRegistry } from "@/games/registry";
import NotFound from "./NotFound";

const DevGame = () => {
  const { slug } = useParams();
  const [score, setScore] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const Game = slug ? gameRegistry[slug] : undefined;
  if (!Game) return <NotFound />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <p className="mb-3 font-mono text-[11px] tracking-widest text-muted-foreground">
        DEV PLAYTEST · {slug}
      </p>
      <div className="relative h-[420px] overflow-hidden rounded-2xl bg-foreground ring-1 ring-foreground/10 sm:h-[520px] lg:h-[min(78vh,860px)]">
        <Suspense fallback={null}>
          <Game key={`${slug}:${run}`}
            onScore={(payload) => { setScore(payload.score); console.log("[dev] score", payload); }}
            onAchievement={(id) => console.log("[dev] achievement", id)}
          />
        </Suspense>
        {score !== null && <div className="absolute inset-0 grid place-content-center gap-3 bg-foreground/80 text-center text-background">
          <p className="font-mono text-lg">{score.toLocaleString()} points</p>
          <button className="rounded-full bg-card px-6 py-3 font-semibold text-foreground" onClick={() => { setScore(null); setRun(n => n + 1); }}>Play again</button>
        </div>}
      </div>
    </div>
  );
};

export default DevGame;
