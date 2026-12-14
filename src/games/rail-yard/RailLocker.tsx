import { useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, LockKeyhole, Play } from "lucide-react";
import { arcadeData, arcadePost } from "@/lib/arcade-api";

const depot = [
  { label: "Standard", effect: "Build your perks from scratch." },
  { label: "Frost glass", effect: "Pulse freezes time for 0.9 s.", goal: "Clear wave 1" },
  { label: "Blood amber", effect: "Heal 3 HP every fifth chain kill.", goal: "Beat the Bellkeeper" },
];
const cart = [
  { label: "Standard", effect: "Ride the original cart." },
  { label: "Bumper", effect: "Block one crash on the first leg.", goal: "Get 10 tickets" },
  { label: "Postmaster", effect: "Earn 100 extra points per seal.", goal: "Get 5 seals in one trip" },
];

type Loadout = { available: number[]; equipped: number };
type Props = { gameId: string; playerId?: string; loading: boolean; children: (kit: number) => ReactNode };

export default function RailLocker({ gameId, playerId, loading, children }: Props) {
  const kits = gameId === "original:dead-end-depot" ? depot : gameId === "original:cinder-run" ? cart : null;
  if (!kits) return children(0);
  if (!playerId) return loading ? <p role="status" className="p-8 text-background">Opening player card…</p> : children(0);
  return <Locker key={playerId} gameId={gameId} playerId={playerId} kits={kits}>{children}</Locker>;
}

function Locker({ gameId, playerId, kits, children }: Required<Omit<Props, "loading">> & { kits: typeof depot }) {
  const [started, start] = useState<number>();
  const args = { p_game_id: gameId, p_expected_player_id: playerId };
  const card = useQuery({
    queryKey: ["rail-loadout", gameId, playerId], enabled: started === undefined,
    retry: false, networkMode: "always", gcTime: 0, refetchOnMount: "always", refetchOnWindowFocus: false,
    queryFn: ({ signal }) => arcadeData<Loadout>("/community/rpc", {
      method: "POST", body: JSON.stringify({ name: "get_rail_loadout", args }), signal,
    }),
  });
  const save = useMutation({
    networkMode: "always",
    mutationFn: (kit: number) => arcadePost<{ equipped: number }>("/community/rpc", {
      name: "set_rail_loadout", args: { ...args, p_kit: kit },
    }),
    onSuccess: result => start(result.equipped),
  });
  // Only the launch action can initialize Wasm. Focus, unlocks and query
  // invalidations during a run must never replace the active kit.
  if (started !== undefined) return children(started);
  const data = card.isError ? undefined : card.data;
  return <section className="relative h-full overflow-y-auto bg-[#412919] text-[#382719]" aria-label="Rail locker">
    <img className="absolute inset-0 size-full object-cover opacity-40" src={`/assets/games/${gameId.slice("original:".length)}.png`} alt="" />
    <div className="relative mx-auto flex min-h-full max-w-xl flex-col justify-center px-3 pb-3 pt-10">
      <div className="overflow-hidden rounded-2xl bg-[#f9e9c8] shadow-xl">
        <div className="bg-[#362419] px-4 py-3 text-[#fff2ca] sm:px-6 sm:py-5">
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#ffbe5b]">Player card · Rail locker</p>
          <h2 className="font-display text-2xl font-extrabold">Choose your starting kit</h2>
          <p className="text-xs">Pick a kit to play. Your card remembers it for next time.</p>
        </div>
        <div className="grid gap-2 p-3 sm:p-5">
          {card.isPending || card.isFetching ? <p role="status">Reading your card…</p> : kits.map(({ label, effect, goal }, index) => {
            const locked = index !== 0 && !data?.available.includes(index);
            const equipped = data?.equipped === index;
            return <button key={label} disabled={locked || save.isPending} autoFocus={equipped}
              onClick={() => equipped || !data ? start(index) : save.mutate(index)}
              className={`flex items-center gap-2 rounded-xl p-3 text-left ring-1 ring-[#432918]/15 enabled:hover:bg-[#ffc960] focus-visible:outline-2 focus-visible:outline-terra sm:p-4 ${equipped ? "bg-[#f8d590]" : "bg-[#fffaed]"}`}>
              {locked ? <LockKeyhole size={18} /> : <Play size={18} fill="currentColor" />}
              <span className="flex-1">
                <span className="block font-display text-base font-extrabold leading-tight sm:text-lg">{label}</span>
                <span className="block text-xs">{locked ? `${goal} to unlock` : effect}</span>
              </span>
              {equipped && <span className="flex items-center gap-1 text-xs font-semibold"><Check size={14} /> Equipped</span>}
            </button>;
          })}
          {save.isPending && <p role="status" className="text-xs">Saving kit…</p>}
          {(save.isError || card.isError) && <p role="alert" className="text-xs">
            {card.isError ? "Card unavailable. Play Standard or " : "Kit not saved. Choose again or "}
            <button className="font-bold underline" onClick={() => { save.reset(); void card.refetch(); }}>retry loading your card</button>.
          </p>}
        </div>
      </div>
    </div>
  </section>;
}
