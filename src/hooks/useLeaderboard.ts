import { useQuery } from "@tanstack/react-query";
import { arcadeData } from "@/lib/arcade-api";

export type LeaderboardPeriod = "daily" | "weekly" | "all";

export interface LeaderboardRow {
  user_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  best_score: number;
  achieved_at: string;
}

/** Best score per player (rolling 24h / 7d windows, or all-time). */
export const useLeaderboard = (gameId: string, period: LeaderboardPeriod) =>
  useQuery({
    queryKey: ["leaderboard", gameId, period],
    queryFn: ({ signal }) => arcadeData<LeaderboardRow[]>(
      `/games/${encodeURIComponent(gameId)}/leaderboard?period=${period}`, { signal },
    ),
    staleTime: 15_000,
  });
