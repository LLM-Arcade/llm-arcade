import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Play, Star } from "lucide-react";
import { gameArt, type Game } from "@/hooks/useGames";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import ArcadeImage from "./ArcadeImage";
import "./spotlight.css";

const art = "/assets/games/canyon-courier/";
const summaries: Record<string, string> = {
  "original:dead-end-depot": "Survive endless waves. Choose your route and face three bosses.",
  "original:cinder-run": "Race through 10 levels. Take the Express for double ticket points.",
  "original:canyon-courier": "Beat the storms and deliver the mail on 10 canyon flights.",
  "original:dead-air": "Only what is on camera is real. Cut between eight cameras to escape.",
  "original:lantern-grove": "Light 10 moonlit groves, from small clearings to sprawling forests.",
};

function FlightPoster() {
  return <div className="flight-poster" aria-hidden="true">
    <img src={`${art}valley.svg`} className="absolute inset-0 size-full" alt="" />
    <img src={`${art}trail.svg`} className="absolute left-[34%] top-[28%] w-[24%]" alt="" />
    <img src={`${art}plane.svg`} className="poster-plane -rotate-[9deg]" alt="" />
    <img src={`${art}letter.svg`} className="absolute left-[44%] top-[64%] w-[5%] rotate-[22deg]" alt="" />
  </div>;
}

export default function Spotlight({ games }: { games: Game[] }) {
  const { data: settings } = useSiteSettings();
  const [selection, setSelection] = useState<string>();
  const features = games.filter(g => g.status === "published").sort((a, b) =>
    Number(b.id === settings?.spotlight_game_id) - Number(a.id === settings?.spotlight_game_id)
    || Number(b.featured) - Number(a.featured) || b.play_count - a.play_count,
  ).slice(0, 4);
  if (!features.length) return null;
  const index = Math.max(0, features.findIndex(g => g.id === selection));
  const game = features[index];
  const flight = game.id === "original:canyon-courier";
  const link = `/game/${game.slug}`;
  const step = (delta: number) => setSelection(features[(index + delta + features.length) % features.length].id);
  return (
    <section aria-label="Featured games" className={`spotlight relative isolate overflow-hidden rounded-[24px] shadow-sm ring-1 ring-foreground/10 ${flight ? "bg-[#ffdfa1] text-[#382218]" : "bg-[#202e21] text-[#fff4d7]"}`}>
      <div aria-live="polite" className="spotlight-slide" key={game.id}>
        <Link to={link} aria-label={`View ${game.title}`} className="absolute inset-0 -z-10">
          {flight ? <FlightPoster /> :
            <ArcadeImage src={gameArt(game)} alt="" className="poster-cover" />}
        </Link>
        <div className="spotlight-copy">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[.16em]">
            <Star className={flight ? "text-[#af3915]" : "text-[#ffbc46]"} size={15} fill="currentColor" />
            Featured game
          </div>
          <h2 className={`mt-3 text-balance font-display font-extrabold leading-[.89] tracking-[-.065em] ${flight ? "poster-title" : "cover-title"}`}>
            {flight ? <>Canyon <br />Courier</> : game.title}
          </h2>
          <p className="spotlight-summary mt-4 line-clamp-2 max-w-[320px] font-medium leading-snug">
            {summaries[game.id] ?? game.description}
          </p>
          <Link to={link} state={{ play: true }} className={`mt-5 inline-flex h-12 w-fit items-center gap-2.5 rounded-full px-7 font-display text-base font-extrabold shadow-sm transition-transform motion-safe:hover:-translate-y-0.5 ${flight ? "bg-[#35241b] text-white hover:bg-terra" : "bg-[#fff1ca] text-foreground hover:bg-white"}`}>
            <Play size={17} fill="currentColor" />Play now
          </Link>
        </div>
      </div>
      {features.length > 1 && <div className="absolute bottom-4 right-4 flex items-center gap-2 sm:bottom-6 sm:right-6">
        <div className="mr-1 flex items-center gap-1 rounded-full bg-foreground/70 px-2.5 py-2">
          {features.map((slide, i) => <button key={slide.id} aria-label={`Show ${slide.title}`} aria-pressed={index === i}
            onClick={() => setSelection(slide.id)} className={`h-2 rounded-full ${index === i ? "w-5 bg-white" : "w-2 bg-white/50 hover:bg-white"}`} />)}
        </div>
        <button aria-label="Previous game" className="grid size-10 place-items-center rounded-full bg-card text-foreground shadow-sm hover:bg-secondary" onClick={() => step(-1)}><ArrowLeft size={19} /></button>
        <button aria-label="Next game" className="grid size-10 place-items-center rounded-full bg-card text-foreground shadow-sm hover:bg-secondary" onClick={() => step(1)}><ArrowRight size={19} /></button>
      </div>}
    </section>
  );
}
