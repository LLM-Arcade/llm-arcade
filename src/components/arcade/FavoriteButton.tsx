import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cloudflareCommunity } from "@/lib/cloudflare-community";
import { useAuth } from "@/contexts/AuthContext";
import { useGameSocialSummary } from "@/hooks/useGameSocialSummary";
import { showError } from "@/utils/toast";
import { Heart } from "lucide-react";
import type { Game } from "@/hooks/useGames";

const FavoriteButton = ({ game }: { game: Game }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: summary } = useGameSocialSummary(game.id);

  const count = summary?.favorite_count ?? 0;
  const mine = !!user && !!summary?.is_favorite;

  const toggle = useMutation({
    mutationFn: async () => {
      if (mine) {
        const { error } = await cloudflareCommunity
          .from("favorites")
          .delete()
          .eq("game_id", game.id)
          .eq("user_id", user!.id);
        if (error) throw error;
      } else {
        const { error } = await cloudflareCommunity
          .from("favorites")
          .insert({ game_id: game.id, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({
      queryKey: ["game-social-summary", game.id],
    }),
    onError: () => showError("Couldn't update your favorites."),
  });

  return (
    <button
      type="button"
      aria-pressed={mine}
      onClick={() => {
        if (!user) {
          showError("Your player card is unavailable. Reload to try again.");
          return;
        }
        toggle.mutate();
      }}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition-all ${
        mine
          ? "bg-terra/10 text-terra ring-terra/40"
          : "text-muted-foreground ring-foreground/10 hover:text-foreground"
      }`}
    >
      <Heart
        className={`h-4 w-4 transition-transform ${
          mine ? "scale-110 fill-terra text-terra" : ""
        }`}
      />
      {mine ? "Favorited" : "Favorite"}
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {count}
      </span>
    </button>
  );
};

export default FavoriteButton;
