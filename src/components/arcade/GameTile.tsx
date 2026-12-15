import { Link } from "react-router-dom";
import { Play } from "lucide-react";
import ArcadeImage from "./ArcadeImage";
import { gameArt, type Game } from "@/hooks/useGames";

export default function GameTile({ game }: { game: Game }) {
  const playable = game.status === "published";
  const fresh = game.id.startsWith("original:");
  return (
    <Link to={`/game/${game.slug}`} className="group min-w-0 rounded-2xl outline-offset-4 focus-visible:outline-terra">
      <div className="relative aspect-[1.24] overflow-hidden rounded-2xl bg-secondary shadow-sm ring-1 ring-foreground/10">
        <ArcadeImage src={gameArt(game)} alt="" loading="lazy"
          className="size-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
        {(!playable || fresh) && <span className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider shadow-sm ${playable ? "bg-card text-terra" : "bg-mustard"}`}>
          {playable ? "NEW" : "SOON"}
        </span>}
      </div>
      <div className="mt-3 flex items-center justify-between gap-1 px-0.5">
        <div className="min-w-0">
          <h3 className="font-display text-base font-extrabold leading-tight tracking-tight group-hover:text-terra sm:text-lg">{game.title}</h3>
          <p className="mt-1 text-xs text-muted-foreground sm:text-[13px]">{game.genre || game.era}</p>
        </div>
        {playable && <span className="hidden size-8 shrink-0 place-items-center rounded-full border border-foreground/15 transition-colors group-hover:border-terra group-hover:bg-terra group-hover:text-white sm:grid">
          <Play size={13} fill="currentColor" className="ml-0.5" />
        </span>}
      </div>
    </Link>
  );
}
