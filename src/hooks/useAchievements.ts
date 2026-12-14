import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cloudflareCommunity } from "@/lib/cloudflare-community";
import { useAuth } from "@/contexts/AuthContext";
import { showAchievementToast } from "@/components/progression/AchievementToast";
import { unlockPlayerAchievement } from "@/lib/arcade-api";
import type { AchievementIntent } from "@/lib/player-intent";

export interface GameAchievement {
  id: string;
  slug: string;
  name: string;
  description: string;
  hint: string;
  xp: number;
  sort_order: number;
  unlock_count: number;
  player_count: number;
}

export const useGameAchievements = (gameId: string) =>
  useQuery({
    queryKey: ["game-achievements", gameId],
    queryFn: async () => {
      const { data, error } = await cloudflareCommunity.rpc("get_game_achievements", {
        p_game_id: gameId,
      });
      if (error) throw error;
      return data as GameAchievement[];
    },
    staleTime: 30_000,
  });

/** Map of achievement_id → unlocked_at for the signed-in user on one game. */
export const useMyUnlocks = (gameId: string) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["my-unlocks", gameId, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await cloudflareCommunity
        .from("user_achievements")
        .select("achievement_id, unlocked_at, achievements!inner(game_id)")
        .eq("user_id", user!.id)
        .eq("achievements.game_id", gameId);
      if (error) throw error;
      const map: Record<string, string> = {};
      for (const row of data as { achievement_id: string; unlocked_at: string }[]) {
        map[row.achievement_id] = row.unlocked_at;
      }
      return map;
    },
  });
};

interface UnlockResult {
  unlocked: boolean;
  name?: string;
  xp?: number;
  reason?: string;
}

/**
 * Server-validated unlock: the RPC checks the slug against the game's
 * approved manifest (achievements table) — games can't invent achievements.
 */
export const useUnlockAchievement = (gameId: string) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (intent: AchievementIntent) =>
      unlockPlayerAchievement<UnlockResult>(intent.playerId, intent.gameId, intent.slug),
    onSuccess: (result, intent) => {
      if (!result?.unlocked) return;
      if (intent.playerId === user?.id && intent.gameId === gameId) showAchievementToast(result.name ?? "Achievement", result.xp ?? 0);
      queryClient.invalidateQueries({ queryKey: ["game-achievements", intent.gameId] });
      queryClient.invalidateQueries({ queryKey: ["my-unlocks", intent.gameId] });
      queryClient.invalidateQueries({ queryKey: ["rail-loadout", intent.gameId, intent.playerId] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["activity"] });
    },
  });
};
