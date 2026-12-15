import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cloudflareCommunity } from "@/lib/cloudflare-community";
import { useAuth } from "@/contexts/AuthContext";
import { useGameSocialSummary } from "@/hooks/useGameSocialSummary";
import { showError } from "@/utils/toast";
import { Star } from "lucide-react";
import type { Game } from "@/hooks/useGames";

const RatingWidget = ({ game }: { game: Game }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [hovered, setHovered] = useState(0);
  const { data: summary } = useGameSocialSummary(game.id);

  const count = summary?.rating_count ?? 0;
  const average = summary?.rating_average ?? 0;
  const mine = user ? summary?.player_rating : undefined;

  const rate = useMutation({
    mutationFn: async (rating: number) => {
      const { error } = await cloudflareCommunity.from("ratings").upsert({
        game_id: game.id,
        user_id: user!.id,
        rating,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({
      queryKey: ["game-social-summary", game.id],
    }),
    onError: () => showError("Couldn't save your rating."),
  });

  const displayed = hovered || mine || Math.round(average);

  return (
    <div>
      <p className="font-mono text-xs tracking-widest text-muted-foreground">RATING</p>
      <div
        className="mt-2 flex items-center gap-1"
        onMouseLeave={() => setHovered(0)}
        role="radiogroup"
        aria-label={`Rate ${game.title}`}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={mine === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onMouseEnter={() => setHovered(n)}
            onClick={() => {
              if (!user) {
                showError("Your player card is unavailable. Reload to try again.");
                return;
              }
              rate.mutate(n);
            }}
            className="rounded-full p-0.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Star
              className={`h-6 w-6 transition-colors ${
                n <= displayed
                  ? "fill-mustard text-mustard"
                  : "text-border"
              }`}
            />
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {count === 0 ? (
          "No ratings yet"
        ) : (
          <>
            <span className="font-mono font-bold text-foreground">
              {average.toFixed(1)}
            </span>{" "}
            · {count} rating{count > 1 ? "s" : ""}
          </>
        )}
        {mine && <span className="ml-1.5 text-olive">· you rated {mine}★</span>}
      </p>
    </div>
  );
};

export default RatingWidget;
