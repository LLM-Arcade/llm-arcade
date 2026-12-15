import { useQuery } from "@tanstack/react-query";
import { gameArtPath, type Era } from "@/data/launch-lineup";
import { arcadeData, ArcadeApiError } from "@/lib/arcade-api";

export interface Game {
  id: string;
  slug: string;
  title: string;
  era: Era;
  genre: string;
  description: string;
  controls: string;
  ai_credit: string;
  track: "A" | "B";
  status: "coming_soon" | "published" | "archived";
  featured: boolean;
  play_count: number;
  score_label: string;
  score_cap: number;
  html_path: string | null;
  art_url: string | null;
  created_by: string | null;
  created_at: string;
}

/** Key art: Storage-hosted for uploaded games, /assets convention otherwise. */
export const gameArt = (game: Pick<Game, "slug" | "art_url">) =>
  game.art_url ?? gameArtPath(game.slug);

export const useGames = () =>
  useQuery({
    queryKey: ["games"],
    queryFn: async ({ signal }) => (await arcadeData<Game[]>("/games", { signal }))
      .map(game => ({ ...game, featured: Boolean(game.featured) })),
    staleTime: 60_000,
  });

export const useGame = (slug: string) =>
  useQuery({
    queryKey: ["game", slug],
    queryFn: async ({ signal }) => {
      try {
        const game = await arcadeData<Game>("/games/" + encodeURIComponent(slug), { signal });
        return { ...game, featured: Boolean(game.featured) };
      } catch (error) {
        if (error instanceof ArcadeApiError && error.status === 404) return null;
        throw error;
      }
    },
  });
