import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Box, ChevronDown, Dices, Gamepad2, LayoutGrid, Mountain, Puzzle, Search, Trophy, Zap } from "lucide-react";
import { useGames } from "@/hooks/useGames";
import GameTile from "./GameTile";
import Spotlight from "./Spotlight";

const categories = [
  { name: "All games", icon: LayoutGrid, match: /.*/ },
  { name: "3D", icon: Box, match: /\b3d\b/i },
  { name: "Arcade", icon: Gamepad2, match: /arcade|flight|flying|maze|breaker/i },
  { name: "Action", icon: Zap, match: /action|shooter|run & gun|defense|interception/i },
  { name: "Puzzle", icon: Puzzle, match: /puzzle|logic/i },
  { name: "Adventure", icon: Mountain, match: /adventure|dungeon|survival/i },
  { name: "Sports", icon: Trophy, match: /sports|skate|racing/i },
];

export default function GameFloor({ discover = false }: { discover?: boolean }) {
  const { data: games = [], isLoading, isError, refetch } = useGames();
  const [params, setParams] = useSearchParams();
  const [category, setCategory] = useState(categories[0]);
  const [era, setEra] = useState("");
  const navigate = useNavigate();
  const search = params.get("q")?.trim() ?? "";
  const eras = Array.from(new Set(games.map(game => game.era)));
  const matches = games.filter(game => (!era || game.era === era)
    && category.match.test(game.genre) && `${game.title} ${game.genre} ${game.era}`.toLowerCase().includes(search.toLowerCase()));
  const visible = matches.filter(game => game.status === "published");
  // Keep teaser pages discoverable, without counting them as playable or
  // sending someone there from Surprise me.
  const upcoming = discover || search || era || category !== categories[0]
    ? matches.filter(game => game.status === "coming_soon") : [];
  const Heading = discover ? "h2" : "h1";
  if (isError) return <div role="alert" className="py-16 text-center">
    <h1 className="font-display text-2xl font-bold">The game floor could not load.</h1>
    <button className="mt-4 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground" onClick={() => void refetch()}>Try again</button>
  </div>;
  return <>
    {discover && <Spotlight games={games} />}
    <section className={discover ? "mt-8 sm:mt-10" : ""}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          <Heading className="font-display text-[26px] font-extrabold tracking-[-.05em] sm:text-[36px]">Game floor</Heading>
          {!isLoading && <span className="rounded-full bg-foreground/[.07] px-2.5 py-1 font-mono text-[10px] sm:text-xs" aria-live="polite">
            <span data-count>{visible.length}</span> PLAYABLE
          </span>}
        </div>
        <button disabled={!visible.length} onClick={() => navigate(`/game/${visible[Math.floor(Math.random() * visible.length)].slug}`, { state: { play: true } })}
          aria-label="Surprise me" title="Surprise me"
          className="flex h-10 items-center gap-2 rounded-full border border-foreground/20 px-4 text-sm font-semibold transition-colors hover:bg-card disabled:opacity-50">
          <Dices size={18} /><span className="max-[420px]:hidden">Surprise me</span>
        </button>
      </div>
      {!discover && <label className="mt-4 flex items-center gap-2 rounded-full border bg-card px-4 sm:hidden">
        <Search size={17} /><input aria-label="Search games" type="search" placeholder="Search games" className="h-11 w-full bg-transparent outline-none"
          value={params.get("q") ?? ""} onChange={e => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })} />
      </label>}
      {search && <p className="mt-3 break-words text-sm">Results for <strong>“{search}”</strong> <button className="ml-2 text-terra underline" onClick={() => setParams({})}>Clear search</button></p>}
      <div className="mb-5 mt-4 flex items-center justify-between gap-3">
        <label className="relative inline-flex h-10 items-center rounded-full bg-terra text-primary-foreground lg:hidden">
          <category.icon size={16} className="pointer-events-none absolute left-3" />
          <select aria-label="Game category" className="h-full cursor-pointer appearance-none rounded-full bg-transparent pl-9 pr-8 text-sm font-semibold"
            value={category.name} onChange={event => setCategory(categories.find(c => c.name === event.target.value) ?? categories[0])}>
            {categories.map(c => <option className="bg-card text-foreground" key={c.name}>{c.name}</option>)}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3" />
        </label>
        <div className="hidden gap-2 p-0.5 lg:flex" role="group" aria-label="Game category">
          {categories.map(c => <button key={c.name} onClick={() => setCategory(c)} aria-pressed={c === category}
            className="flex h-[38px] shrink-0 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold ring-1 ring-foreground/15 transition-colors hover:ring-terra aria-pressed:bg-terra aria-pressed:text-white aria-pressed:ring-terra">
            <c.icon size={16} />{c.name}
          </button>)}
        </div>
        <label className="relative ml-auto inline-flex h-9 shrink-0 items-center">
          <select aria-label="Filter by era" value={era} onChange={e => setEra(e.target.value)}
            className="h-full cursor-pointer appearance-none rounded-full bg-transparent pl-2 pr-7 text-sm font-semibold hover:text-terra">
            <option value="">All eras</option>
            {eras.map(name => <option key={name}>{name}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-1" size={16} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
        {isLoading ? Array.from({ length: 5 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-2xl bg-secondary" />)
          : visible.map(game => <GameTile key={game.id} game={game} />)}
      </div>
      {!isLoading && !visible.length && !upcoming.length && <div className="my-16 text-center">
        <p className="font-display text-xl font-bold">No games match those filters.</p>
        <button className="mt-3 font-semibold text-terra underline" onClick={() => { setCategory(categories[0]); setEra(""); setParams({}); }}>Show all games</button>
      </div>}
    </section>
    {upcoming.length > 0 && <section className="mt-10">
      <h2 className="mb-4 font-display text-2xl font-extrabold tracking-tight">Coming soon</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {upcoming.map(game => <GameTile key={game.id} game={game} />)}
      </div>
    </section>}
  </>;
}
